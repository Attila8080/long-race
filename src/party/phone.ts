// The phone controller's shell: joining, the lobby, staying connected, and the hosting phone's own controls.
// What a player sees once the game is on comes from the game (PhoneGame).
import { RelayClient, relayUrl, newRid, cleanCode, CODE_LEN, CODE_ALPHABET } from '../net/relay';
import { follow, nameFromUrl, handName, rememberName, myName, joinedAs, gameGone, codeWords } from '../handoff';
import { doorHtml, type OpenSeat } from '../seat';
import { linkNote, linkWords } from '../linknote';
import type { GameRules, PartyView, PhoneCtx, PhoneGame, ToHost, ToPhone, TvGame } from './types';
import { esc, joinLink, seated, setupRows, type HostApi } from './host';
import { phoneHero } from './start';
import { Board } from './board';
import { phoneEnd } from './loop';
import { board as where } from './where';
import { unlock, tone } from './audio';
import { PhoneSheet } from '../sheet';
import { Bench } from './bench';
import { myCupKey, type BenchView } from './leg';

export function startPhone(G: GameRules, P: PhoneGame, tv: TvGame, codeFromUrl: string, host?: HostApi) {
  document.body.className = 'phone party-phone ' + G.id;
  const app = document.createElement('div'); app.id = 'app'; document.body.appendChild(app);
  const status = document.createElement('div'); status.className = 'status'; status.hidden = true; document.body.appendChild(status);
  const RID = G.id + '.rid', NAME = G.id + '.name';
  const rid = localStorage.getItem(RID) || newRid(); localStorage.setItem(RID, rid);
  let name = (host ? handName() : nameFromUrl()) || myName() || localStorage.getItem(NAME) || localStorage.getItem('longrace.name') || '';
  let code = cleanCode(codeFromUrl), v: PartyView | null = null, offset = 0, client: RelayClient | null = null;
  let joined = false, waiting = false, wantJoin = false, error = '', lastKey = '';
  let cup = '', sat: BenchView | null = null; // one game of a tournament: what to say about it, and what whoever sits out sees
  const bench = new Bench(m => client?.send(m)), me = myCupKey(newRid);
  const local = !!host && host.local, known = name; if (local && !name) name = 'Player 1'; // nobody to tell them apart from
  let solo = local, phoneHost = false, leg = false, door: OpenSeat[] = []; // the seats a latecomer can have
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
    if (!url && !local) { error = 'This game has no server address yet.'; render(true); return; }
    if (known || !local) { joinedAs(name, host ? '' : code); if (host) rememberName(name); } keepAwake();
    client?.close(); const c = local ? phoneEnd : new RelayClient(url); client = c;
    c.onEvent = e => {
      switch (e.k) {
        case 'welcome': case 'host': heard.length = 0; joined = true; error = ''; status.hidden = true; send({ t: 'hello', rid, name, me }); break;
        case 'gone': if (e.id === c.host) say(board.on ? "Waiting for the host's phone…" : 'Waiting for the TV…'); break;
        case 'down': say(linkWords(e.why, !board.on)); break;
        case 'error': if (/No room|closed|not valid|full|left the game|Removed/.test(e.msg)) leave(e.msg); else { error = e.msg; render(true); } break;
        case 'msg': {
          const m = e.d as ToPhone; if (!m) break;
          if (!host && follow(m, 'phone', name)) { c.close(); client = null; return; }
          if (m.t === 'full') leave(`This game is full (${G.maxPlayers} players).`);
          else if (m.t === 'live') { if (v) { clock(m.now, m.held); tv.live?.(m.d, m.now); } }
          else if (m.t === 'bench') { if (v && !host) { location.reload(); return; } /* taken off in the middle: a clean page, without the game's own gamepad or sounds */ sat = m.d; waiting = true; v = null; board.show(null, false); render(); }
          else if (m.t === 'wait') { waiting = true; sat = null; door = m.seats || []; v = null; board.show(null, false); render(true); }
          else if (m.t === 'state' && m.s) {
            if (m.s.game !== G.id) { leave('That code is for a different game.'); break; }
            const before = v; v = m.s; phoneHost = !!m.ph; solo = !!m.solo; leg = !!m.leg; clock(m.now, m.held); waiting = false; sat = null; cup = m.cup || ''; board.show(v, !!m.alone, !!m.fx); where.name = m.alone ? 'the board' : 'the TV';
            if (board.on && (!before || before.phase.k !== v.phase.k)) scrollTo(0, 0); // the new screen starts under the picture
            if (v.phase.k !== 'lobby') P.changed(v, before, ctx);
            render();
          }
        }
      }
    };
    c.open({ code, name, rid });
    const rq = new URLSearchParams(location.search).get('relay');
    if (!local) history.replaceState(null, '', location.pathname + (host ? '?host' : '?join=' + code) + (rq ? '&relay=' + encodeURIComponent(rq) : ''));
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
    if (waiting && sat) return bench.screen(sat);
    if (waiting) return { key: 'waiting' + JSON.stringify(door), body: doorHtml(door) };
    if (!v) return { key: 'connecting' + error, body: `<div class="watch"><div class="tv">📺</div><p>${error ? esc(error) : 'Finding the game…'}</p></div>` };
    if (local && v.phase.k === 'lobby') return { key: 'soon', body: '<div class="watch"><p>Here we go…</p></div>' };
    if (v.phase.k === 'lobby') {
      const why = host ? G.canStart(host.s) : '';
      return { key: 'lobby' + v.v + cup + JSON.stringify(v.settings) + /* a new host starts counting v again */ (host ? host.code + why : ''), body: `${cup ? `<p class="prompt center">${esc(cup)}</p>` : ''}${P.lobby(v, ctx)}
        ${cup ? '' : host ? sheet.hostCard() + `<button class="big stick" data-a="h:start" ${why ? 'disabled' : ''}>${why || 'Start the game'}</button>` : `<p class="hint center">The game starts from the TV or the hosting phone.</p><p class="foot"><button data-a="rename">Playing as ${esc(name)}. Change name</button></p>`}` };
    }
    const sc = P.screen(v, ctx);
    if (v.phase.k !== 'over') return sc;
    if (cup) return { key: sc.key + cup, body: sc.body + `<p class="hint center">${esc(cup)}</p>` + (host ? '<button class="big" data-a="h:again">On to the table</button>' : '') };
    if (solo) return { key: sc.key + 'solo', body: sc.body + `<button class="big" data-a="${host ? 'h:again' : 'again'}">Play again</button><button class="big alt" data-a="${host ? 'h:menu' : 'quitall'}" data-v="menu">Pick another game</button>${local ? '<button class="big alt" data-a="friends">Play it with friends<small>They join with a code</small></button>' : ''}` };
    return { key: sc.key, body: sc.body + (host ? '<button class="big" data-a="h:again">Play again</button>' : '<p class="hint center">The host picks what happens next.</p>') + (host ? '<button class="big alt" data-a="h:menu">Main menu</button>' : '') };
  }
  const sheet = new PhoneSheet({
    dir: G.dir, word: 'game', board, phase: () => (joined && v ? (leg && /^(lobby|over)$/.test(v.phase.k) ? 'cup' : v.phase.k) : ''), cup: () => leg, solo: () => solo, code: () => code, link: () => joinLink(code), render: () => render(true), tell: send, onTv: () => !phoneHost,
    host: host ? { rows: pre => setupRows(G, host.s, pre), seats: () => seated(G, host.s, rid), act: (a, x) => { if (a === 'switch') rememberName(name); host.act(a, x); } } : null,
  });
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
    return sheet.page(screen());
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
  // any press at all lets the sound out, on the picture too. iPhones count a finger lifting, not one landing
  for (const ev of ['touchend', 'click', 'keydown']) addEventListener(ev, () => unlock(), { passive: true });
  app.addEventListener('click', e => {
    const b = (e.target as HTMLElement).closest('button') as HTMLButtonElement | null; if (!b || b.disabled) return;
    if (stale(b)) { render(true); return; }
    keepAwake(); unlock(); tone(700, 0, 0.05, 'triangle', 0.05);
    const a = b.dataset.a || '';
    if (sheet.press(b)) return;
    if (a.slice(0, 2) === 'b-') { if (bench.press(a, b.dataset.v || '')) render(true); return; }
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
      case 'again': send({ t: 'again' }); return;
      case 'friends': { const q = new URLSearchParams(location.search), rq = q.get('relay'), w = q.get('with'); location.href = location.pathname + '?host' + (w ? '&with=' + encodeURIComponent(w) : '') + (rq ? '&relay=' + encodeURIComponent(rq) : ''); return; }
      case 'take': send({ t: 'take', rid: b.dataset.r || '' }); return;
      case 'rename': client?.close(); client = null; joined = false; v = null; board.show(null, false); codeFromUrl = code; break;
    }
    render(true);
  });
  app.addEventListener('keydown', e => { if (e.key === 'Enter' && (e.target as HTMLElement).tagName === 'INPUT') (app.querySelector('[data-a=join]') as HTMLButtonElement | null)?.click(); });

  if (host) {
    host.onChange = () => {
      if (wantJoin && host.code && !client) { wantJoin = false; code = host.code; join(); }
      else if (host.code && client && code !== host.code) { code = host.code; join(); } // the old room had gone, so the host opened a new one
    };
    if (local) { join(); return; }
    if (name && host.resumed) { wantJoin = true; host.onChange(); }
    render(true);
  } else if (code.length === CODE_LEN && name) join(); else render(true);
}
