// The host: holds the one true game, seats players, and sends each phone only its own view. Normally this is the TV;
// with headless, a phone runs it quietly behind its own controller. Follows the site's other hosts (src/snakes/host.ts).
import { RelayClient, relayUrl, newRid, cleanName } from '../net/relay';
import { takeHandoff, handOff, switchPanelTv } from '../handoff';
import { Bouncer, kickHtml } from '../kick';
import { Door, lostSeat, rekey } from '../seat';
import { gameHref, menuHref } from '../tvlock';
import type { GameRules, PartyState, PartyView, ToHost, ToPhone, TvGame } from './types';
import { seats, sit, setOnline, addBot, removeBot, cycleLevel, choose } from './seats';
import { Stage } from './stage';
import { sound, saveSound, unlock, blocked, bed, soundReport } from './audio';
import { quality, setQuality } from '../quality';
import { showStart } from './start';

export interface HostApi {
  readonly s: PartyState; readonly code: string; readonly netError: string; readonly resumed: boolean;
  /** the host's buttons: 'set:key', 'bot', 'nobot', 'level', 'start', 'again', 'end', 'kick', 'switch' */
  act(a: string, v?: string): void;
  onChange: () => void;
}
export function esc(t: unknown) { return String(t).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]!)); }
export function joinLink(code: string) {
  const u = new URL(location.href), rq = u.searchParams.get('relay'); u.search = ''; u.hash = '';
  u.searchParams.set('join', code); if (rq) u.searchParams.set('relay', rq); return u.toString();
}

export function startHost(G: GameRules, tv: TvGame | null): HostApi {
  const headless = !tv, SAVE = G.id + (headless ? '.phonehost.v1' : '.save.v1'), RID = G.id + (headless ? '.phonehost.rid' : '.host.rid');
  let s: PartyState = G.newGame();
  const hand = takeHandoff(G.dir); // arriving from another game: the same room, so everyone's phone comes along
  const rid = hand ? hand.rid : localStorage.getItem(RID) || newRid(); localStorage.setItem(RID, rid);
  const url = relayUrl(location.search);
  const peers = new Map<number, string>(), watchers = new Set<number>();
  let client: RelayClient | null = null, code = '', netError = '', resumed = false;
  const door = new Door((to, m) => client?.sendTo(to, m)); // latecomers
  const bouncer = new Bouncer(peers, () => (client ? (d: any) => client!.send(d) : null));

  // The game's clock stands still while the host can't hear the phones, so nobody's time runs out on them. Everything the game is told
  // about time comes from clock(). An open link has to show a sign of life every few seconds, or it is asked, and replaced if it is dead.
  const QUIET = 5000; let held = 0, tickAt = Date.now(), askedAt = 0; // ms
  const clock = () => Date.now() - held;
  function time() {
    const now = Date.now(), dt = now - tickAt; tickAt = now; if (!client || !seats(s).some(p => !p.bot)) return;
    const quiet = client.quietFor > QUIET; if (code && (quiet || !client.connected)) held += Math.max(0, dt);
    if (client.quietFor > QUIET / 2 && now - askedAt > 2000) { askedAt = now; if (quiet) client.wake(); else client.ask(); }
  }

  // ---------- the room ----------
  function connect(resume = '') {
    if (!url) { netError = 'No relay address yet: phones cannot join.'; return; }
    client?.close(); peers.clear(); watchers.clear(); door.clear();
    const c = new RelayClient(url); client = c; if (resume) c.code = resume;
    c.onEvent = e => {
      switch (e.k) {
        case 'welcome': code = e.code; netError = ''; save(true); break;
        case 'gone': {
          const p = peers.get(e.id); peers.delete(e.id); watchers.delete(e.id); door.leave(e.id); last.delete(e.id);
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
    if (m.t === 'hello' && typeof m.rid === 'string') { hello(from, m.rid.slice(0, 32), cleanName(String(m.name || ''))); return; }
    if (m.t === 'take') { const n = door.take(from, m.rid, s, peers); if (n) { s = n; last.delete(from); } else door.tell(s); return; }
    const p = peers.get(from);
    if (m.t === 'act' && p && s.players[p] && m.a && typeof m.a === 'object') G.act(s, p, m.a, clock());
  }
  function hello(from: number, prid: string, name: string) {
    if (!prid || /^bot\d/.test(prid) || prid in Object.prototype) return;
    if (bouncer.isBanned(prid)) { bouncer.refuse(from); return; }
    const mine = lostSeat(s, prid, name); if (mine) { s = rekey(s, mine, prid); s.v++; } // the same person on another browser or phone
    const r = sit(G, s, prid, name);
    if (r === 'in') { peers.set(from, prid); door.leave(from); last.delete(from); return; }
    if (r === 'started') door.add(from, prid, name, s); // a latecomer takes over a seat, or gets one when the next game's lobby opens
    else client?.sendTo(from, { t: 'full' } as ToPhone);
  }

  // ---------- sending: every phone gets its own view, and only when it changed ----------
  // The relay allows about 30 messages a second from one connection, so a busy room sends in batches.
  const last = new Map<number, string>(); let sentAt = 0, timer: any = null;
  function flush() {
    timer = null; sentAt = Date.now(); if (!client || !client.connected) return;
    const alone = headless && !watchers.size; // the phones then show the board themselves
    const fx = away();
    const put = (to: number, v: PartyView) => {
      const { v: _n, ...rest } = v, k = alone + '|' + fx + JSON.stringify(rest); if (last.get(to) === k) return;
      last.set(to, k); client!.sendTo(to, { t: 'state', s: v, now: clock(), ...(held ? { held } : {}), ...(alone ? { alone } : {}), ...(fx ? { fx } : {}) } as ToPhone);
    };
    peers.forEach((p, id) => { if (s.players[p]) put(id, G.viewFor(s, p)); });
    if (watchers.size) { const v = G.viewFor(s, null); watchers.forEach(id => put(id, v)); }
  }
  /** the phones make the effects, and this TV only the music */
  const away = () => !headless && !!tv && !!tv.phoneFx && sound.on && sound.phones;
  let seenV = -1;
  function after(force = false) {
    if (!force && s.v === seenV) return; seenV = s.v;
    if (door.size) { if (s.phase.k === 'lobby') door.empty().forEach(([id, p]) => hello(id, p.rid, p.name)); else door.tell(s); }
    if (!timer) timer = setTimeout(flush, Math.max(20, sentAt + (peers.size + watchers.size) * 45 - Date.now()));
    save(); controls(); api.onChange();
  }

  // ---------- saving: a reloaded host picks the game up again ----------
  let savedAt = 0, saveLater: any = null;
  function save(now = false) {
    const t = Date.now(), wait = savedAt + 1000 - t;
    // at most once a second, but the latest change is always written, and at once if the page is closing
    if (!now && wait > 0 && s.phase.k !== 'over') { if (!saveLater) saveLater = setTimeout(() => save(true), wait); return; }
    clearTimeout(saveLater); saveLater = null; savedAt = t;
    try { localStorage.setItem(SAVE, JSON.stringify({ s, code, at: t })); } catch { /* */ }
  }
  addEventListener('pagehide', () => { if (saveLater) save(true); });
  function load(): { s: PartyState; code: string; at: number } | null {
    try { const d = JSON.parse(localStorage.getItem(SAVE) || 'null'); if (d && d.s && d.s.game === G.id && Date.now() - d.at < 4 * 3600e3 && d.s.phase.k !== 'lobby' && d.s.phase.k !== 'over') return d; } catch { /* */ }
    return null;
  }
  function resume(d: { s: PartyState; code: string }) {
    s = d.s; const now = clock(); seats(s).forEach(p => { if (!p.bot) { p.online = false; p.offAt = now + 15000; } }); // phones need a moment to come back
    G.wake(s, now); s.v++; connect(d.code);
  }

  const api: HostApi = {
    get s() { return s; }, get code() { return code; }, get netError() { return netError; }, get resumed() { return resumed; },
    act(a, v = '') {
      if (a.slice(0, 4) === 'set:') choose(G, s, a.slice(4), +v);
      else switch (a) {
        case 'bot': addBot(G, s); break;
        case 'nobot': removeBot(s); break;
        case 'level': cycleLevel(G, s, v); break;
        case 'start': if (s.phase.k === 'lobby' && !G.canStart(s)) G.start(s, clock()); break;
        case 'again': case 'end': if (s.phase.k !== 'lobby') { const n = s.v; s = G.newGame(s); s.v = n + 1; } break;
        case 'kick': {
          const p = s.players[v]; if (!p || p.bot) break; bouncer.remove(v);
          if (s.phase.k === 'lobby') { delete s.players[v]; s.v++; } else setOnline(s, v, false, clock()); break;
        }
        case 'switch': clearTimeout(saveLater); saveLater = null; try { localStorage.removeItem(SAVE); } catch { /* */ } handOff(m => client?.send(m), v, code, rid, headless, () => client?.close()); return;
      }
      after(true);
    },
    onChange: () => {},
  };

  // ---------- the TV's buttons ----------
  let ui: HTMLElement | null = null, key = '', panel: '' | 'resume' | 'end' | 'switch' | 'people' | 'tv' = '', kickAsk = '', saved: ReturnType<typeof load> = null;
  function controls(force = false) {
    if (!ui) return;
    const ph = s.phase.k, all = seats(s), bots = all.filter(p => p.bot), people = all.filter(p => !p.bot), why = G.canStart(s);
    if ((ph === 'lobby' || ph === 'over') && panel === 'end') panel = '';
    if (ph !== 'lobby' && panel === 'people') panel = '';
    const k = [ph, panel, kickAsk, sound.on, sound.music, sound.phones, JSON.stringify(s.settings), all.map(p => p.rid + p.name + p.level).join(), why].join('|');
    if (k === key && !force) return; key = k;
    const b = (a: string, text: string, cls = '', v = '') => `<button class="tvbtn ${cls}" data-a="${a}" data-v="${esc(v)}">${text}</button>`;
    const box = (h: string, p: string, row: string) => `<div id="resume"><h2>${h}</h2><p>${p}</p><div class="row">${row}</div></div>`;
    const corner = `<div class="corner">${b('sound', !sound.on ? 'Sound off' : blocked() ? 'Press for sound' : 'Sound on')}${sound.on && tv && tv.phoneFx ? b('fx', sound.phones ? 'Effects: phones' : 'Effects: TV') : ''}${b('music', sound.music ? 'Music on' : 'Music off')}${b('tv', 'Picture: ' + (quality.high ? 'high' : 'low'))}${b('full', 'Full screen')}
      ${ph === 'lobby' ? b('watch', "Show a phone's game") + b('menu', 'Main menu') : ph === 'over' ? '' : b('endask', 'End game')}${b('switchask', 'Switch game')}</div>`;
    let h = '';
    if (panel === 'resume' && saved) h = box('A game is still going', seats(saved.s).length + ' players. Carry on?', b('resume', 'Resume', 'go') + b('fresh', 'New game'));
    else if (panel === 'switch') h = switchPanelTv(G.dir) + corner;
    else if (panel === 'tv') h = box('Picture on this TV', 'High is smoother, with more detail in close-ups. If the sound or the picture stutters, choose low. Words are sharp in both.', b('pic', (quality.high ? '' : '✓ ') + 'Low', '', 'low') + b('pic', (quality.high ? '✓ ' : '') + 'High', '', 'high') + b('panelno', 'Done', 'go')).replace('</div></div>', '</div><p id="tvstat"></p></div>') + corner;
    else if (panel === 'end') h = box('End this game?', "Everyone goes back to the lobby, and this game can't be picked up again.", b('panelno', 'Keep playing') + b('end', 'Yes, end it', 'go')) + corner;
    else if (panel === 'people') h = `<div id="resume"><h2>Players</h2>
      ${bots.length ? `<p>Press a computer player to change how clever it is</p><div class="row wrap">${bots.map(p => b('level', `${esc(p.name)}: ${G.levels[p.level]}`, '', p.rid)).join('')}</div>` : ''}
      ${people.length ? `<p>Remove someone</p><div class="row wrap">${kickHtml(people, kickAsk, 'tvbtn')}</div>` : ''}<p></p><div class="row">${b('panelno', 'Done', 'go')}</div></div>` + corner;
    else if (ph === 'over') h = `<div class="lobbyctl party over">${b('again', 'Play again', 'go')}${b('menu', 'Main menu')}</div>` + corner;
    else if (ph === 'lobby') h = `<div class="lobbyctl party">
      ${G.settings.map(o => `<div class="seg"><span>${o.label}</span>${o.opts.map((x, i) => b('set:' + o.key, x.name, s.settings[o.key] === x.v ? 'on' : '', String(i))).join('')}</div>`).join('')}
      <div class="seg"><span>Computer players</span>${all.length < G.maxPlayers ? b('bot', '+ Add') : ''}${bots.length ? b('nobot', '− Remove') : ''}${all.length ? b('people', 'Skill or remove…') : ''}</div>
      <button class="tvbtn go" data-a="start" ${why ? 'disabled' : ''}>${why || 'Start the game'}</button></div>` + corner;
    else h = corner;
    ui.innerHTML = h;
  }
  function press(b: HTMLButtonElement) {
    const a = b.dataset.a || '', v = b.dataset.v || '', rq = new URLSearchParams(location.search).get('relay');
    switch (a) {
      case 'sound': if (b.textContent === 'Press for sound') break; sound.on = !sound.on; saveSound(); after(true); break;
      case 'fx': sound.phones = !sound.phones; saveSound(); if (away()) bed({}); after(true); break;
      case 'music': sound.music = !sound.music; saveSound(); break;
      case 'tv': panel = 'tv'; break;
      case 'pic': setQuality(v === 'high'); break;
      case 'full': document.documentElement.requestFullscreen?.().catch(() => {}); break;
      case 'menu': location.href = menuHref(); return;
      case 'watch': location.href = gameHref(G.dir, false).split('?')[0] + '?watch' + (rq ? '&relay=' + encodeURIComponent(rq) : ''); return;
      case 'endask': panel = 'end'; break;
      case 'switchask': panel = 'switch'; break;
      case 'people': panel = 'people'; kickAsk = ''; break;
      case 'panelno': case 'switchno': panel = ''; break;
      case 'resume': panel = ''; if (saved) resume(saved); break;
      case 'fresh': panel = ''; try { localStorage.removeItem(SAVE); } catch { /* */ } connect(); break;
      case 'kick': kickAsk = b.dataset.r || ''; break;
      case 'kickno': kickAsk = ''; break;
      case 'kickyes': kickAsk = ''; api.act('kick', b.dataset.r); break;
      default: if (a === 'end') panel = ''; api.act(a, v);
    }
    controls(true);
  }

  // ---------- start up ----------
  const q = new URLSearchParams(location.search), seed = q.get('bots'), speed = +(q.get('speed') || 1);
  if (speed > 1) G.speedUp(speed);
  if (seed !== null) for (let i = 0; i < Math.max(1, Math.min(G.maxPlayers, +seed || 2)); i++) addBot(G, s);
  if (tv) {
    document.body.className = 'host';
    const cv = document.createElement('canvas'); cv.id = 'cv'; document.body.appendChild(cv);
    ui = document.createElement('div'); ui.id = 'hostui'; document.body.appendChild(ui);
    ui.addEventListener('click', e => { unlock(); const b = (e.target as HTMLElement).closest('button') as HTMLButtonElement | null; if (b && !b.disabled) press(b); });
    for (const ev of ['pointerdown', 'keydown', 'touchend']) addEventListener(ev, () => unlock(), { passive: true });
    let view: PartyView = G.viewFor(s, null), at = '';
    const stage = new Stage(cv, tv, () => { const k = s.v + s.phase.k; if (k !== at) { at = k; view = G.viewFor(s, null); } return { v: view, info: { code, joinUrl: code ? joinLink(code) : '', now: clock(), fx: away() }, netError }; }); stage.start();
    setInterval(() => { const el = document.getElementById('tvstat'); if (el) el.textContent = `Now: picture ${stage.report()}. Sound ${soundReport()}.`; }, 500);
    // the button says so when the browser is still holding the sound back. Only its words change, so nobody's press is lost
    setInterval(() => { const b = ui!.querySelector('.corner [data-a=sound]'), w = !sound.on ? 'Sound off' : blocked() ? 'Press for sound' : 'Sound on'; if (b && b.textContent !== w) b.textContent = w; }, 1000);
  }
  saved = load();
  if (hand) { resumed = true; connect(hand.code); }
  else if (headless && saved) { resumed = true; resume(saved); }
  else if (saved && seed === null && Date.now() - saved.at < 180000) { resumed = true; resume(saved); } // the page fell over or was reloaded a moment ago: straight back in
  else if (saved && seed === null) panel = 'resume';
  else connect();
  controls(true);
  // the start screen comes first, unless there is a game to carry on or people already on their way here
  if (tv && tv.start && ui && !hand && !panel && !resumed && seed === null) { unlock(); showStart(tv.start, G.title, G.tagline, ui, () => { unlock(); (ui!.querySelector('[data-a=bot]') as HTMLElement | null)?.focus(); }); }
  setInterval(() => { time(); G.advance(s, clock()); after(); }, 50);
  (window as any).__k = { get s() { return s; }, get code() { return code; }, now: clock }; // for automated tests
  return api;
}
