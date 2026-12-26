// The phone controller's shell: joining, the lobby, staying connected, and the hosting phone's own controls.
// What a player sees once the game is on comes from the game (PhoneGame).
import { RelayClient, relayUrl, newRid, cleanCode, CODE_LEN, CODE_ALPHABET } from '../net/relay';
import { follow, nameFromUrl, handName, rememberName, switchCardPhone, myName, joinedAs, gameGone, codeWords } from '../handoff';
import { doorHtml, type OpenSeat } from '../seat';
import { linkNote, linkWords } from '../linknote';
import { kickHtml } from '../kick';
import { menuHref } from '../tvlock';
import type { GameRules, PartyView, PhoneCtx, PhoneGame, ToHost, ToPhone, TvGame } from './types';
import { esc, joinLink, type HostApi } from './host';
import { seats } from './seats';
import { phoneHero } from './start';
import { Board } from './board';
import { board as where } from './where';
import { unlock, tone } from './audio';
import qrcode from 'qrcode-generator';

export function startPhone(G: GameRules, P: PhoneGame, tv: TvGame, codeFromUrl: string, host?: HostApi) {
  document.body.className = 'phone party-phone ' + G.id;
  const app = document.createElement('div'); app.id = 'app'; document.body.appendChild(app);
  const status = document.createElement('div'); status.className = 'status'; status.hidden = true; document.body.appendChild(status);
  const RID = G.id + '.rid', NAME = G.id + '.name';
  const rid = localStorage.getItem(RID) || newRid(); localStorage.setItem(RID, rid);
  let name = (host ? handName() : nameFromUrl()) || myName() || localStorage.getItem(NAME) || localStorage.getItem('longrace.name') || '';
  let code = cleanCode(codeFromUrl), v: PartyView | null = null, offset = 0, client: RelayClient | null = null;
  let joined = false, waiting = false, wantJoin = false, error = '', lastKey = '', kickAsk = '', panel: '' | 'end' | 'switch' = '';
  let door: OpenSeat[] = []; // the seats a latecomer can have
  linkNote(status, () => client);
  const url = relayUrl(location.search);
  const send = (m: ToHost) => client?.send(m);
  const ctx: PhoneCtx = { rid, get alone() { return board.on; }, now: () => Date.now() + offset, send: a => send({ t: 'act', a }), render: () => render(true) };

  const board = new Board(tv, () => ({ rid, code, joinUrl: code ? joinLink(code) : '', now: ctx.now() }), !!host, P.busy ? () => !!v && P.busy!(v, ctx) : null); document.body.insertBefore(board.el, app);

  // the host's clock, from the quickest of its recent messages: a slow one would leave this phone's countdowns behind the others'
  const heard: number[] = []; let stood = 0; // how long the host's clock has stood still in all, see host.ts
  function clock(at: number, held = 0) { const d = at - Date.now(); if (held !== stood || (heard.length && Math.abs(d - offset) > 5000)) heard.length = 0; stood = held; heard.push(d); if (heard.length > 20) heard.shift(); offset = Math.max(...heard); }
  function leave(why: string) { if (/No room|not valid|closed|left the game/.test(why) && !host) { gameGone(code); codeFromUrl = code = ''; } error = codeWords(why); joined = waiting = false; v = null; board.show(null, false); client?.close(); client = null; render(true); }
  function join() {
    if (!url) { error = 'This game has no server address yet.'; render(true); return; }
    joinedAs(name, host ? '' : code); keepAwake();
    client?.close(); const c = new RelayClient(url); client = c;
    c.onEvent = e => {
      switch (e.k) {
        case 'welcome': case 'host': heard.length = 0; joined = true; error = ''; status.hidden = true; send({ t: 'hello', rid, name }); break;
        case 'gone': if (e.id === c.host) say(board.on ? "Waiting for the host's phone…" : 'Waiting for the TV…'); break;
        case 'down': say(linkWords(e.why, !board.on)); break;
        case 'error': if (/No room|closed|not valid|full|left the game|Removed/.test(e.msg)) leave(e.msg); else { error = e.msg; render(true); } break;
        case 'msg': {
          const m = e.d as ToPhone; if (!m) break;
          if (!host && follow(m, 'phone', name)) { c.close(); client = null; return; }
          if (m.t === 'full') leave(`This game is full (${G.maxPlayers} players).`);
          else if (m.t === 'wait') { waiting = true; door = m.seats || []; v = null; board.show(null, false); render(true); }
          else if (m.t === 'state' && m.s) {
            if (m.s.game !== G.id) { leave('That code is for a different game.'); break; }
            const before = v; v = m.s; clock(m.now, m.held); waiting = false; board.show(v, !!m.alone, !!m.fx); where.name = m.alone ? 'the board' : 'the TV';
            if (board.on && (!before || before.phase.k !== v.phase.k)) scrollTo(0, 0); // the new screen starts under the picture
            if (v.phase.k !== 'lobby') P.changed(v, before, ctx);
            render();
          }
        }
      }
    };
    c.open({ code, name, rid });
    const rq = new URLSearchParams(location.search).get('relay');
    history.replaceState(null, '', location.pathname + (host ? '?host' : '?join=' + code) + (rq ? '&relay=' + encodeURIComponent(rq) : ''));
    render(true);
  }
  function say(t: string) { status.textContent = t; status.hidden = false; }
  let lock: any = null;
  async function keepAwake() { try { if ('wakeLock' in navigator && !lock) { lock = await (navigator as any).wakeLock.request('screen'); lock.addEventListener('release', () => { lock = null; }); } } catch { /* not allowed yet */ } }
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') { client?.wake(); keepAwake(); } });
  addEventListener('pageshow', () => client?.wake());

  // ---------- screens ----------
  function screen(): { key: string; body: string } {
    if (!joined) {
      const boxes = Array.from({ length: CODE_LEN }, (_, i) => `<i class="${i === code.length ? 'cur' : ''}">${code[i] || ''}</i>`).join('');
      const pick = host || codeFromUrl ? '' : `<div class="card"><label class="fld">Room code, from the TV or the host's phone</label><div class="codebox">${boxes}</div>
        <div class="letters">${[...CODE_ALPHABET].map(l => `<button class="lt" data-a="letter" data-l="${l}">${l}</button>`).join('')}<button class="lt del" data-a="del" aria-label="Delete">⌫</button></div></div>`;
      return { key: ['join', code, error, wantJoin].join('|'), body: `${phoneHero(P.start)}<div class="title"><h1 class="ptitle">${G.title}</h1><p>${G.tagline}</p></div>${pick}
        <div class="card"><label class="fld" for="name">Your name</label><input class="inp" id="name" maxlength="16" autocomplete="off" value="${esc(name)}" placeholder="Name"></div>
        ${error ? `<p class="err">${esc(error)}</p>` : ''}<button class="big" data-a="join" ${wantJoin ? 'disabled' : ''}>${wantJoin ? 'Opening a room…' : host ? 'Host the game' : 'Join the game'}</button>
        <div class="card rules">${P.rules}</div>` };
    }
    if (waiting) return { key: 'waiting' + JSON.stringify(door), body: doorHtml(door) };
    if (!v) return { key: 'connecting' + error, body: `<div class="watch"><div class="tv">📺</div><p>${error ? esc(error) : 'Finding the game…'}</p></div>` };
    if (v.phase.k === 'lobby') {
      const why = host ? G.canStart(host.s) : '';
      return { key: 'lobby' + v.v + kickAsk + (host ? host.code + why : ''), body: `${P.lobby(v, ctx)}
        ${host ? hostCard(host) + `<button class="big" data-a="h:start" ${why ? 'disabled' : ''}>${why || 'Start the game'}</button>` : `<p class="hint center">The game starts from the TV or the hosting phone.</p><p class="foot"><button data-a="rename">Playing as ${esc(name)}. Change name</button></p>`}` };
    }
    const sc = P.screen(v, ctx);
    if (v.phase.k !== 'over') return sc;
    return { key: sc.key, body: sc.body + (host ? '<button class="big" data-a="h:again">Play again</button>' : '<p class="hint center">The host picks what happens next.</p>') + (host ? `<a class="big alt" href="${menuHref()}">Main menu</a>` : '') };
  }
  function hostCard(h: HostApi) {
    const all = seats(h.s), bots = all.filter(p => p.bot), people = all.filter(p => !p.bot && p.rid !== rid);
    let img = ''; try { const q = qrcode(0, 'M'); q.addData(joinLink(h.code)); q.make(); img = q.createDataURL(6, 2); } catch { /* */ }
    return `<div class="card hostcard"><label class="fld">You're hosting. Others scan this or type the code.</label>
      <div class="hostjoin">${img ? `<img src="${img}" alt="QR code to join">` : ''}<div class="hcode">${esc(h.code)}</div></div>
      ${G.settings.map(o => `<label class="fld">${o.label}</label><div class="seg">${o.opts.map((x, i) => `<button class="${h.s.settings[o.key] === x.v ? 'on' : ''}" data-a="h:set:${o.key}" data-v="${i}">${x.name}${x.small ? `<small>${x.small}</small>` : ''}</button>`).join('')}</div>`).join('')}
      <label class="fld">Computer players</label><div class="seg"><button data-a="h:nobot" ${bots.length ? '' : 'disabled'}>− Remove</button><span class="cnt">${bots.length}</span><button data-a="h:bot" ${all.length < G.maxPlayers ? '' : 'disabled'}>+ Add</button></div>
      ${bots.length ? `<p class="hint">Tap a computer player to change how clever it is.</p><div class="seg wrap">${bots.map(p => `<button data-a="h:level" data-v="${p.rid}">${esc(p.name)}<small>${G.levels[p.level]}</small></button>`).join('')}</div>` : ''}
      ${people.length ? `<label class="fld">Remove a player</label><div class="seg wrap kick">${kickHtml(people, kickAsk, '')}</div>` : ''}
      <p class="hint">Keep this phone on this page. No TV needed: the board is on every phone. To add one, open the game on it and choose "Show a phone's game here".</p></div>`;
  }
  // redrawing takes the button away from under a finger, and the tap is lost: wait until it lifts
  let pressedAt = 0;
  app.addEventListener('pointerdown', () => { pressedAt = Date.now(); });
  for (const ev of ['pointerup', 'pointercancel']) addEventListener(ev, () => { if (pressedAt) setTimeout(() => { pressedAt = 0; render(); }, 60); }); // the click comes just after
  /** the screen moved on while this button was held: is it still on the new one? If not, the tap was meant for something that has gone */
  const words = (b: HTMLElement) => { const c = b.cloneNode(true) as HTMLElement; for (const x of Array.from(c.querySelectorAll('small,[data-until]'))) x.remove(); return c.textContent; };
  function stale(b: HTMLElement) {
    const { key, body } = page(); if (key === lastKey) return false;
    const t = document.createElement('div'); t.innerHTML = body;
    return !Array.from(t.querySelectorAll('button')).some(x => !x.disabled && x.dataset.a === b.dataset.a && x.dataset.v === b.dataset.v && words(x) === words(b));
  }
  function page() {
    const ni = document.getElementById('name') as HTMLInputElement | null; if (ni) name = ni.value.slice(0, 16);
    let { key, body } = screen();
    if (host && joined && v) {
      const live = v.phase.k !== 'lobby' && v.phase.k !== 'over'; if (!live && panel === 'end') panel = '';
      key += '|' + panel;
      if (panel === 'end') body = `<div class="card center"><p class="prompt">End this game?</p><p class="sub">Everyone goes back to the lobby, and this game can't be picked up again.</p><div class="row2"><button class="big alt" data-a="panelno">Keep playing</button><button class="big" data-a="h:end">Yes, end it</button></div></div>`;
      else if (panel === 'switch') body = switchCardPhone(G.dir);
      else body += `<p class="foot hostfoot">${live ? '<button data-a="endask">End game</button> · ' : ''}<button data-a="switchask">Switch game</button></p>`;
    }
    if (joined && v && board.on && !panel) { key += '|' + board.speaker; body += `<p class="foot hostfoot spk"><button data-a="speaker">${board.speaker ? '🔊 Music and sounds: on' : '🔇 Music and sounds: off'}</button></p>`; } else if (joined && v && board.fx && !panel) { key += '|fx' + board.fxOn; body += `<p class="foot hostfoot spk"><button data-a="fx">${board.fxOn ? '🔊 Sound effects on this phone: on' : '🔇 Sound effects on this phone: off'}</button></p>`; } else if (joined && v) key += '|tv';
    return { key, body };
  }
  function render(force = false) {
    const { key, body } = page(), held = Date.now() - pressedAt < 3000;
    if (force || (key !== lastKey && !held && !(document.activeElement && document.activeElement.tagName === 'INPUT' && app.contains(document.activeElement)))) { lastKey = key; app.innerHTML = body; if (joined && P.drawn) P.drawn(app); board.acting(app); }
    tick();
  }
  /** countdowns: any element with data-until, and {s} in data-fmt for the seconds */
  function tick() {
    for (const el of Array.from(app.querySelectorAll<HTMLElement>('[data-until]'))) {
      const n = Math.max(0, Math.ceil((+el.dataset.until! - ctx.now()) / 1000)); el.textContent = el.dataset.fmt!.replace('{s}', String(n)); el.classList.toggle('low', n <= 10);
    }
  }
  (window as any).__now = ctx.now; // for automated tests
  setInterval(() => render(), 250);

  // ---------- buttons ----------
  app.addEventListener('click', e => {
    const b = (e.target as HTMLElement).closest('button') as HTMLButtonElement | null; if (!b || b.disabled) return;
    if (stale(b)) { render(true); return; }
    keepAwake(); unlock(); tone(700, 0, 0.05, 'triangle', 0.05);
    const a = b.dataset.a || '';
    if (a.slice(0, 2) === 'h:') { if (a === 'h:end') panel = ''; host?.act(a.slice(2), b.dataset.v); render(true); return; }
    if (a.slice(0, 2) === 'g-') { if (v && P.press(a, b, v, ctx)) render(true); return; }
    switch (a) {
      case 'letter': if (code.length < CODE_LEN) code += b.dataset.l; error = ''; break;
      case 'del': code = code.slice(0, -1); break;
      case 'join': {
        const ni = document.getElementById('name') as HTMLInputElement | null; name = (ni ? ni.value : name).trim().slice(0, 16);
        if (!name) { error = 'Type your name first'; break; }
        localStorage.setItem(NAME, name); error = '';
        if (host) { if (host.code) { code = host.code; join(); return; } wantJoin = true; break; }
        if (code.length !== CODE_LEN) { error = `The room code has ${CODE_LEN} letters`; codeFromUrl = ''; break; }
        join(); return;
      }
      case 'take': send({ t: 'take', rid: b.dataset.r || '' }); return;
      case 'rename': client?.close(); client = null; joined = false; v = null; board.show(null, false); codeFromUrl = code; break;
      case 'speaker': board.setSpeaker(!board.speaker); break;
      case 'fx': board.setFx(!board.fxOn); break;
      case 'endask': panel = 'end'; break;
      case 'switchask': panel = 'switch'; break;
      case 'panelno': case 'switchno': panel = ''; break;
      case 'switch': rememberName(name); host?.act('switch', b.dataset.v); return;
      case 'kick': kickAsk = b.dataset.r || ''; break;
      case 'kickno': kickAsk = ''; break;
      case 'kickyes': kickAsk = ''; host?.act('kick', b.dataset.r); break;
    }
    render(true);
  });
  app.addEventListener('keydown', e => { if (e.key === 'Enter' && (e.target as HTMLElement).tagName === 'INPUT') (app.querySelector('[data-a=join]') as HTMLButtonElement | null)?.click(); });

  if (host) {
    host.onChange = () => {
      if (wantJoin && host.code && !client) { wantJoin = false; code = host.code; join(); }
      else if (host.code && client && code !== host.code) { code = host.code; join(); } // the old room had gone, so the host opened a new one
    };
    if (name && host.resumed) { wantJoin = true; host.onChange(); }
    render(true);
  } else if (code.length === CODE_LEN && name) join(); else render(true);
}
