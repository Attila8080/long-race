// 1000 to 1 on the phone: join with the code on the TV, then answer each puzzle privately.
// Inputs: big A-D buttons, a number keypad, letter tiles, or a keyboard for typed answers.
// From rung 100 on, the phone asks before every rung: save your score, or play on?

import { RelayClient, relayUrl, newRid, cleanCode, CODE_LEN, CODE_ALPHABET } from '../net/relay';
import { setupRows, seated, type ToHost, type ToPhone, type HostApi } from './host';
import { esc } from './host';
import { State, Player, list, COLORS, COLOR_NAMES, SAVE_FROM, SUDDEN_FROM, MAX_PLAYERS, STAGES, stageOf, standings, inPlay } from './engine';
import { inputFor, tilesFor, clean, cleanNumber } from './check';
import { artFile } from './art';
import { unlock, sfx, bed } from './audio';
import { LinkGuard } from './link';
import { MiniHouse } from './mini';
import { follow, nameFromUrl, handName, rememberName, myName, joinedAs, gameGone, codeWords } from '../handoff';
import { joinLink } from '../panel';
import { PhoneSheet } from '../sheet';
import { doorHtml, type OpenSeat } from '../seat';
import { linkNote, linkWords } from '../linknote';
import { Renderer } from './render';
import type { HofView } from './host';
import { oldBoard } from '../party/older';
const DIR = '1000/'; // this game's folder

const RID = 'thousand.rid', NAME = 'thousand.name';

/** The phone's answer pad. With host, this phone also runs the show (no TV needed) and shows the host's controls. */
export function startPhone(codeFromUrl: string, host?: HostApi) {
  document.body.className = 'phone kphone';
  const bg = artFile('T4_phone');
  if (bg) document.body.style.background = `linear-gradient(rgba(18,5,9,.55),rgba(18,5,9,.85)),url(${bg}) center top/cover no-repeat,#120509`;
  const app = document.createElement('div'); app.id = 'app'; document.body.appendChild(app);
  const status = document.createElement('div'); status.className = 'status'; status.hidden = true; document.body.appendChild(status);

  const rid = localStorage.getItem(RID) || newRid(); localStorage.setItem(RID, rid);
  let name = myName() || localStorage.getItem(NAME) || localStorage.getItem('longrace.name') || '';
  // coming from another game with everyone: the name comes along
  const carried = host ? handName() : nameFromUrl(); if (carried) { name = carried; localStorage.setItem(NAME, name); }
  let code = cleanCode(codeFromUrl);
  let s: State | null = null, offset = 0, client: RelayClient | null = null, joined = false, error = '', lastKey = '';
  // what this phone is putting together before it sends it
  let draftStep = -1, draft = '', tilesUsed: number[] = [], sentStep = -1, sentText = '';
  let door: OpenSeat[] | null = null; // the seats a latecomer can have, while this phone hasn't one
  linkNote(status, () => client);
  const url = relayUrl(location.search);
  const me = (): Player | undefined => (s ? s.players[rid] : undefined);
  let phoneHost = false; // another phone, or this one, runs the game
  const send = (m: ToHost) => client?.send(m);
  // an answer or a choice the host hasn't confirmed yet: sent again if it got lost while the link was down
  let pending: ToHost | null = null, pendingStep = -1, resentAt = 0, stateAt = 0, hostGone = false;
  const commit = (m: ToHost) => { pending = m; pendingStep = s ? s.step : -1; resentAt = Date.now(); send(m); };
  function checkPending() {
    if (!pending || !s) return;
    const ph = s.phase, r = s.cur;
    let missing = false;
    if (pending.t === 'decide') missing = ph.k === 'decide' && s.step === pendingStep && !ph.choice[rid];
    else if (pending.t === 'ans' || pending.t === 'pass') missing = ph.k === 'ask' && !!r && r.n === pending.n && !r.answers[rid];
    if (!missing) { pending = null; return; }
    if (Date.now() - resentAt > 1500) { resentAt = Date.now(); send(pending); }
  }
  const hostNow = () => Date.now() + offset;
  let wantJoin = false, hostTick = '', groupDraft: string | null = null;
  if (host) {
    host.onChange = () => {
      if (host.code && code !== host.code) { code = host.code; codeFromUrl = code; }
      if (wantJoin && host.code && !client) { wantJoin = false; join(); }
      const k = host.code + host.netError + host.s.v; if (k !== hostTick) { hostTick = k; render(); }
    };
  }

  function join() {
    if (!url) { error = 'This game has no server address yet.'; render(true); return; }
    joinedAs(name, host ? '' : code); keepAwake();
    client?.close();
    const c = new RelayClient(url); client = c;
    c.onEvent = e => {
      switch (e.k) {
        case 'welcome': if (!joined && !s) sfx('join'); joined = true; error = ''; status.hidden = true; stateAt = Date.now(); hostGone = c.host < 0; send({ t: 'hello', rid, name }); break;
        case 'host': hostGone = false; stateAt = Date.now(); send({ t: 'hello', rid, name }); status.hidden = true; break;
        case 'gone': if (e.id === c.host) { hostGone = true; status.textContent = tv ? 'Waiting for the TV…' : 'Waiting for the host…'; status.hidden = false; } break;
        case 'down': status.textContent = linkWords(e.why, tv); status.hidden = false; break;
        case 'error': error = codeWords(e.msg); if (/No room|closed|not valid|full|left the game|Removed/.test(e.msg)) { joined = false; s = null; door = null; c.close(); if (!host && /No room|not valid/.test(e.msg)) { gameGone(code); code = ''; } } render(true); break;
        case 'msg': {
          const m = e.d as ToPhone; if (!m) break;
          if (!host && follow(m, 'phone', name)) { c.close(); client = null; return; } // the host moved everyone to another game
          if (m.t === 'wait') { door = m.seats || []; s = null; render(true); break; }
          if (m.t === 'full') { error = `This show is full (${MAX_PLAYERS} players).`; joined = false; s = null; c.close(); render(true); break; }
          if (m.t === 'state' && m.s && door && !m.s.players[rid]) break; // still at the door
          if (m.t === 'state' && m.s) {
            if ((m.s as any).game !== '1000to1') { error = 'That code is for a different game.'; joined = false; s = null; c.close(); render(true); break; }
            stateAt = Date.now(); hostGone = false; guard.heard(); status.hidden = true;
            if (m.hof) hof = m.hof;
            phoneHost = !!m.ph; const tvNow = m.tv !== false, tvChanged = tvNow !== tv; tv = tvNow;
            if (!s || m.s.v >= s.v || m.s.v < s.v - 500) { s = m.s; door = null; offset = m.now - Date.now(); mini.set(s, rid); checkPending(); render(tvChanged); }
            else if (tvChanged) render(true);
          }
          break;
        }
      }
    };
    c.open({ code, name, rid });
    const rq = new URLSearchParams(location.search).get('relay');
    history.replaceState(null, '', location.pathname + (host ? '?host' : '?join=' + code) + (rq ? '&relay=' + rq : ''));
    render(true);
  }
  let lock: any = null;
  async function keepAwake() { try { if ('wakeLock' in navigator && !lock) { lock = await (navigator as any).wakeLock.request('screen'); lock.addEventListener('release', () => { lock = null; }); } } catch { /* not allowed yet */ } }
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') { client?.wake(); keepAwake(); } });
  addEventListener('pageshow', () => client?.wake());
  addEventListener('online', () => client?.wake());
  // The host sends the show every few seconds. Silence means the link is broken somewhere: say hello
  // again (the host answers with the state), then start a fresh connection. A link stuck down comes
  // back the same way. Meanwhile the phone says it's still here, so the host can tell if its own end died.
  const guard = new LinkGuard({
    connected: () => (client && client.wanted && (joined || !error) ? client.connected : null),
    restart: () => join(),
    quietFor: () => (joined && client?.connected && !hostGone && !door ? Date.now() - stateAt : 0),
    nudgeMs: 15000, nudge: () => send({ t: 'hello', rid, name }),
    quietMs: 30000,
  });
  setInterval(() => { if (joined && client?.connected) send({ t: 'alive' }); }, 3000); // see quiet() in host.ts
  (window as any).__ps = () => (s ? s.step : -1); // for automated tests

  // ---------- the little theatre (no TV in the room) ----------
  let tv = true; // the host says whether a big screen shows the show
  const mini = new MiniHouse();
  // the little theatre is the picture; the TV's own screen runs unseen, for its music, effects and reading aloud
  let hof: HofView = { group: 'Family', top: [] };
  const show = new Renderer(document.createElement('canvas'), () => ({ s: s!, code: '', joinUrl: '', netError: '', offset, board: { group: hof.group, top: n => hof.top.slice(0, n) } }));
  const stage = oldBoard<State>(app, { tv: show, onto: g => { show.g = g; }, crop: () => null, hush: () => bed(null), now: hostNow, rid, busy: () => true, loud: !!host });
  function placeMini() {
    if (tv || !joined || !s || sheet.panel) { mini.el.remove(); return; }
    // under what the player needs now, above the Settings button
    const before = app.querySelector('.gearfoot');
    if (before?.parentElement) before.parentElement.insertBefore(mini.el, before); else app.appendChild(mini.el);
  }

  // ---------- screens ----------
  // ---------- Settings, and the hosting phone's set-up ----------
  const sheet = new PhoneSheet({
    dir: DIR, word: 'show', board: stage, phase: () => (joined && s && me() ? s.phase.k : ''), code: () => code, link: () => joinLink(code), render: () => render(true), tell: send, onTv: () => !phoneHost, menu: () => mainMenu(),
    host: host ? { rows: pre => setupRows(host.s, pre), seats: () => seated(host.s, rid), act: (a, v) => { if (a === 'switch') rememberName(name); host.act(a, v); },
      extra: () => `<div class="bxrow"><h3>Hall of Fame group (scores are kept on this phone)</h3><div class="grprow"><input id="hgroup" class="inp" maxlength="24" autocomplete="off" value="${esc(groupDraft ?? host.group)}"><button class="bx" data-a="h-group"><b>Save</b></button></div></div>` } : null,
  });
  // redrawing takes the button away from under a finger, and the tap is lost: wait until it lifts
  let pressedAt = 0;
  app.addEventListener('pointerdown', () => { pressedAt = Date.now(); });
  for (const ev of ['pointerup', 'pointercancel']) addEventListener(ev, () => { if (pressedAt) setTimeout(() => { pressedAt = 0; render(); }, 60); }); // the click comes just after
  function render(force = false) {
    if (!force && Date.now() - pressedAt < 3000) return;
    const ni = document.getElementById('name') as HTMLInputElement | null; if (ni) name = ni.value.slice(0, 16);
    stage.show(joined && s ? s as any : null, !tv && joined);
    const v = sheet.page(screen());
    if (!force && v.key === lastKey) { tick(); return; }
    if (!force && document.activeElement?.tagName === 'INPUT' && app.contains(document.activeElement) && v.key.startsWith(lastKey.split('#')[0])) { tick(); return; }
    lastKey = v.key; app.innerHTML = v.body; tick(); placeMini();
    const ti = document.getElementById('typed') as HTMLInputElement | null; if (ti) { ti.value = draft; ti.focus(); }
  }
  // the clock, without redrawing the screen
  function tick() {
    const el = document.getElementById('clock'); if (!el || !s) return;
    const until = s.phase.k === 'ask' && s.cur ? s.cur.ends : s.phase.k === 'decide' ? s.phase.until : 0;
    const left = Math.max(0, Math.ceil((until - hostNow()) / 1000)); el.textContent = left + 's';
    el.classList.toggle('low', left <= 5);
  }
  setInterval(() => { tick(); if (s && s.phase.k === 'ask' && s.cur && hostNow() > s.cur.ends && sentStep !== s.cur.n) render(); }, 250);

  function bar(p: Player) {
    const rung = s!.step >= 0 ? s!.ladder[Math.min(s!.step, s!.ladder.length - 1)] : 1000;
    const st = p.status === 'in' ? `<b class="hearts">${'♥'.repeat(Math.max(0, p.lives))}</b>${rung <= SUDDEN_FROM ? ' last life' : ''}` : p.status === 'saved' ? 'saved' : 'out';
    return `<div class="kbar" style="--c:${COLORS[p.color]}"><i class="kdot"></i><b>${esc(p.name)}</b><span>${s!.phase.k === 'lobby' ? '' : `${p.score} pts · ${st}`}</span></div>`;
  }

  function mainMenu() { client?.close(); client = null; const rq = new URLSearchParams(location.search).get('relay'); location.href = '../' + (rq ? '?relay=' + encodeURIComponent(rq) : ''); }

  function screen(): { key: string; body: string } {
    if (joined && !s && door) return { key: 'door' + JSON.stringify(door), body: doorHtml(door) };
    if (!joined || !s) {
      const needCode = !host && (!codeFromUrl || !!error);
      const busy = (!!client && !error) || wantJoin;
      return {
        key: 'join' + error + joined + (needCode ? code : '') + busy + (host ? host.netError : ''),
        body: `<div class="title"><h1 class="ktitle">1000 to 1</h1><p>${host ? 'Host a show on this phone' : 'How many in a thousand would get it right?'}</p></div>
        <div class="card">
          ${needCode ? `<label class="fld">Room code: tap the letters on the TV or the host's phone</label>
            <div class="codebox">${Array.from({ length: CODE_LEN }, (_, i) => `<i class="${i === code.length ? 'cur' : ''}">${code[i] || ''}</i>`).join('')}</div>
            <div class="letters">${CODE_ALPHABET.split('').map(ch => `<button class="lt" data-a="letter" data-l="${ch}">${ch}</button>`).join('')}<button class="lt del" data-a="del">⌫</button></div>` : ''}
          <label class="fld" for="name" style="margin-top:12px">Your name</label>
          <input id="name" class="inp" maxlength="16" autocomplete="off" value="${esc(name)}" placeholder="e.g. Grandma">
        </div>
        ${error ? `<p class="err">${esc(error)}</p>` : ''}
        ${host && host.netError && !host.code ? `<p class="err">${esc(host.netError)}</p>` : ''}
        <button class="big" data-a="join" ${busy ? 'disabled' : ''}>${busy ? (host ? 'Opening the theatre…' : 'Taking your seat…') : host ? 'Open the theatre' : 'Take my seat'}</button>
        <p class="foot keep">${host ? 'This phone runs the show, so keep it on and on this page. A TV is optional.' : 'Keep this page open. Your phone is your answer pad. The theatre is on the TV, or on here if there is no TV.'}</p>`,
      };
    }
    const p = me();
    if (!p) return { key: 'wait', body: `<div class="watch"><p>Finding your seat…</p></div>` };
    const ph = s.phase, r = s.cur;
    switch (ph.k) {
      case 'lobby': return {
        key: 'lobby' + p.color + list(s).length + p.name + (host ? host.s.v + host.code : ''),
        body: bar(p) + (host ? sheet.hostCard() + '<button class=\"big stick\" data-a=\"start\">Raise the curtain</button>' : '') + `<div class="card center"><p class="sub">Your seat in the theatre</p><div class="bigdot" style="--c:${COLORS[p.color]}"></div><p class="prompt">You're the ${COLOR_NAMES[p.color].toLowerCase()} dot</p>
          <button class="big alt toggle" data-a="color">Change colour</button></div>${host ? '' : '<p class="foot"><button data-a="rename">Change name</button></p>'}
          <div class="card rules"><b>How it works</b><p>${s.ladder.length} puzzles, from ones 900 in 1,000 people get right down to ones only 1 in 1,000 gets. Harder rungs are worth more, and getting every one right scores a perfect 1,000. How many really got each one right is only revealed on the night, so the points move a little from show to show.</p>
          <p>You have ${s.settings.lives} ${s.settings.lives === 1 ? 'life' : 'lives'}. A wrong answer costs one; lose them all and you\u2019re out, with your score halved. From rung 100, before every puzzle you choose: <b>save</b> your score, or <b>play on</b>. From rung 10 everyone is down to <b>one life</b>. You get one pass.</p></div>
          ${host ? '' : '<p class="hint center">Waiting for the host to raise the curtain…</p>'}<p class="foot">${list(s).length} of ${MAX_PLAYERS} seats taken. ${host ? 'Only you can start the show.' : 'The host starts the show.'}</p>`,
      };
      case 'intro': return { key: 'intro', body: bar(p) + `<div class="prompt huge">Find your dot</div><p class="sub lg">You're sitting among 1,000 people in the theatre ${tv ? 'on the TV' : 'below'}. The show is about to start.</p>` };
      case 'decide': {
        const rung = s.ladder[s.step];
        if (p.status !== 'in') return { key: 'decide-watch' + p.status, body: bar(p) + watching(p) };
        const c = ph.choice[rid];
        return {
          key: 'decide' + s.step + (c || ''),
          body: bar(p) + (rung === SUDDEN_FROM && !c ? `<div class="card center warn"><p class="prompt">Only ONE life from here</p><p class="sub">One wrong answer and you\u2019re out, with your score halved. Are you sure you don\u2019t want to save?</p></div>` : `<p class="sub">${rung === SAVE_FROM ? 'From now on you can bank your score before every puzzle.' : 'Next puzzle'}</p>`) + `
            <div class="prompt huge">Only ${rung} in 1,000</div><p class="sub lg">worth about ${s.worth[s.step] ?? 1} ${(s.worth[s.step] ?? 1) === 1 ? 'point' : 'points'} · <span id="clock" class="clock"></span></p>
            ${c ? `<div class="card center"><p class="prompt">${c === 'save' ? `You saved ${p.score} points` : 'You\u2019re playing on!'}</p><p class="sub">Waiting for the others…</p></div>`
              : `<button class="big alt" data-a="save">Save my ${p.score} points<small>and stop playing</small></button>
                 <button class="big" data-a="go">Play on<small>${p.lives <= 1 || rung <= SUDDEN_FROM ? 'last life: a wrong answer puts you out, score halved' : `${p.lives} lives left`}${p.passUsed ? '' : ' · you still have your pass'}</small></button>`}`,
        };
      }
      case 'ask': return ask(p);
      case 'reveal': return reveal(p);
      case 'over': {
        const st = standings(s), place = st.findIndex(x => x.rid === rid) + 1;
        return { key: 'over' + place + p.score, body: bar(p) + `<div class="prompt huge">${place === 1 ? 'You won!' : 'You came ' + ordinal(place)}</div><p class="sub lg">${p.score} points${p.best ? ` · your hardest: ${p.best} in 1,000` : ''}</p>
          <div class="card">${st.map((x, i) => `<div class="row3"><i class="kdot" style="--c:${COLORS[x.color]}"></i><span>${i + 1}. ${esc(x.name)}</span><b>${x.score}</b></div>`).join('')}</div>
          ${host ? '<button class="big" data-a="again">Play again</button>' : '<p class="hint center">The host picks what happens next.</p>'}<button class="big alt" data-a="menu">Main menu</button>` };
      }
    }
  }

  function watching(p: Player) {
    return `<div class="card center"><p class="prompt">${p.status === 'saved' ? `You saved ${p.score} points` : 'You\u2019re out'}</p><p class="sub">You can still play along for fun.${tv ? ' Watch the TV.' : ''}</p></div>`;
  }

  function ask(p: Player): { key: string; body: string } {
    const r = s!.cur!, pz = r.puzzle, how = inputFor(pz), crowd = p.status !== 'in';
    if (draftStep !== r.n) { draftStep = r.n; draft = ''; tilesUsed = []; }
    const head = `<div class="kchip">Only ${r.rung} in 1,000 · about ${s!.worth[r.n] ?? 1} ${(s!.worth[r.n] ?? 1) === 1 ? 'pt' : 'pts'} · <span id="clock" class="clock"></span></div>
      ${crowd ? '<p class="sub">Playing along for fun</p>' : ''}<div class="kq">${esc(pz.q)}</div>${pz.rebus ? `<div class="krebus">${rebusHtml(pz.rebus)}</div>` : ''}`;
    if (sentStep === r.n || r.answers[rid]) return { key: 'sent' + r.n, body: bar(p) + head + `<div class="card center"><p class="prompt">${sentText === 'PASS' || r.answers[rid]?.pass ? 'You passed' : 'Locked in'}</p>${sentText && sentText !== 'PASS' ? `<p class="kans">${esc(sentText)}</p>` : ''}<p class="sub">${tv ? 'Look at the TV…' : 'Waiting for the others…'}</p></div>` };
    if (hostNow() > r.ends) return { key: 'late' + r.n, body: bar(p) + head + `<div class="card center"><p class="prompt">Time's up</p></div>` };
    const canPass = !crowd && !p.passUsed && r.rung <= SAVE_FROM && r.rung !== s!.ladder[s!.ladder.length - 1];
    const passBtn = canPass ? `<button class="big alt toggle" data-a="pass">Use my pass</button>` : '';
    let input = '';
    if (how === 'choice') input = `<div class="opts">${pz.choices!.map((c, i) => `<button class="opt" data-a="pick" data-i="${i}"><b>${'ABCD'[i]}</b> ${esc(c)}</button>`).join('')}</div>`;
    else if (how === 'number') input = `<div class="kdisp">${esc(draft) || '&nbsp;'}</div><div class="pad">${['1', '2', '3', '4', '5', '6', '7', '8', '9', '.', '0', '⌫'].map(k => `<button class="lt" data-a="key" data-k="${k}">${k}</button>`).join('')}</div>
      <button class="big" data-a="send" ${draft ? '' : 'disabled'}>Lock in</button>`;
    else if (how === 'tiles') {
      const tiles = tilesFor(pz);
      input = `<div class="kdisp">${esc(draft) || '&nbsp;'}</div><div class="tiles">${tiles.map((t, i) => `<button class="lt ${tilesUsed.includes(i) ? 'used' : ''}" data-a="tile" data-i="${i}" ${tilesUsed.includes(i) ? 'disabled' : ''}>${t}</button>`).join('')}<button class="lt del" data-a="untile">⌫</button></div>
      <button class="big" data-a="send" ${draft ? '' : 'disabled'}>Lock in</button>`;
    } else input = `<input id="typed" class="inp" maxlength="60" autocomplete="off" autocorrect="off" autocapitalize="characters" spellcheck="false" placeholder="Type your answer">
      <p class="sub" id="preview"></p><button class="big" data-a="send">Lock in</button>`;
    return { key: 'ask' + r.n + '#' + (how === 'typed' || how === 'exact' ? '' : draft + tilesUsed.join()), body: bar(p) + head + input + passBtn };
  }

  function reveal(p: Player): { key: string; body: string } {
    const r = s!.cur!, res = r.results[rid] || '';
    const msg = res === 'right' ? `<div class="kres ok">Right! +${r.pts}</div>`
      : res === 'pass' ? `<div class="kres">Passed</div>`
      : res === 'crowd-right' ? `<div class="kres ok">You'd have got it!</div>`
      : res === 'crowd-wrong' ? `<div class="kres">Not this time</div>`
      : res === 'wrong' || res === 'none' ? `<div class="kres bad">${res === 'none' ? 'No answer' : 'Wrong'}${p.status === 'out' ? ': you\u2019re out' : p.lives > 0 ? ` · ${p.lives} ${p.lives === 1 ? 'life' : 'lives'} left` : ''}</div>${p.status === 'out' ? `<p class="sub">Your score is halved to ${p.score}.</p>` : ''}`
      : `<div class="kres">Watching</div>`;
    return { key: 'rev' + r.n + res, body: bar(p) + msg + `<p class="sub lg">Tonight ${r.k} in 1,000 got it right · worth ${r.pts} ${r.pts === 1 ? 'point' : 'points'}</p><div class="card"><p class="sub">The answer</p><p class="kans">${esc(r.puzzle.a)}</p><p>${esc(r.puzzle.explain)}</p></div>
      <p class="sub">${STAGES[stageOf(r.rung)]} · ${inPlay(s!).length} still playing</p>` };
  }

  // ---------- taps ----------
  app.addEventListener('click', e => {
    unlock();
    const b = (e.target as HTMLElement).closest('button') as HTMLButtonElement | null; if (!b || b.disabled) return;
    if (b.dataset.a === 'h-group') { host?.act('group', groupDraft ?? host.group); groupDraft = null; render(true); return; }
    if (sheet.press(b)) return;
    const r = s?.cur;
    switch (b.dataset.a) {
      case 'rename': joined = false; client?.close(); client = null; s = null; codeFromUrl = code; render(true); return;
      case 'take': send({ t: 'take', rid: b.dataset.r || '' }); return;
      case 'letter': if (code.length < CODE_LEN) code += b.dataset.l; render(true); return;
      case 'del': code = code.slice(0, -1); render(true); return;
      case 'join': {
        name = ((document.getElementById('name') as HTMLInputElement)?.value || '').trim().slice(0, 16);
        if (!name) { error = 'Type your name first.'; render(true); return; }
        if (host) {
          localStorage.setItem(NAME, name); error = '';
          if (host.code) { code = host.code; codeFromUrl = code; join(); } else { wantJoin = true; render(true); }
          return;
        }
        if (code.length < CODE_LEN) { error = 'Type the 4-letter code.'; render(true); return; }
        localStorage.setItem(NAME, name); error = ''; codeFromUrl = code; join(); return;
      }
      case 'color': send({ t: 'color' }); return;
      // only the host (or the TV) starts the show or plays again
      case 'start': host?.act('start'); return;
      case 'again': host?.act('again'); return;
      case 'menu': if (host) host.act('menu'); else mainMenu(); return;
      case 'save': commit({ t: 'decide', c: 'save' }); return;
      case 'go': commit({ t: 'decide', c: 'go' }); return;
      case 'pick': if (r) { const i = +b.dataset.i!; sentStep = r.n; sentText = 'ABCD'[i] + '. ' + r.puzzle.choices![i]; commit({ t: 'ans', n: r.n, v: i }); render(true); } return;
      case 'key': { const k = b.dataset.k!; draft = k === '⌫' ? draft.slice(0, -1) : (draft + k).slice(0, 20); render(); return; }
      case 'tile': if (r) { const i = +b.dataset.i!; tilesUsed.push(i); draft += tilesFor(r.puzzle)[i]; render(); } return;
      case 'untile': tilesUsed.pop(); draft = draft.slice(0, -1); render(); return;
      case 'pass': if (r) { sentStep = r.n; sentText = 'PASS'; commit({ t: 'pass', n: r.n }); render(true); } return;
      case 'send': {
        if (!r) return;
        const ti = document.getElementById('typed') as HTMLInputElement | null; if (ti) draft = ti.value;
        if (!draft.trim()) return;
        sentStep = r.n; sentText = draft.trim(); commit({ t: 'ans', n: r.n, v: draft.trim() }); render(true); return;
      }
    }
  });
  app.addEventListener('input', e => {
    const t = e.target as HTMLInputElement;
    if (t.id === 'typed') { draft = t.value; const pv = document.getElementById('preview'); if (pv && s?.cur) pv.textContent = draft.trim() ? 'Reads as: ' + (inputFor(s.cur.puzzle) === 'number' ? cleanNumber(draft) : clean(draft).toUpperCase()) : ''; }
    if (t.id === 'name') name = t.value;
    if (t.id === 'hgroup') groupDraft = t.value;
  });
  app.addEventListener('keydown', e => { if (e.key === 'Enter' && (e.target as HTMLElement).id === 'typed') (app.querySelector('[data-a=send]') as HTMLButtonElement | null)?.click(); });

  if (host) { if (name && host.resumed) wantJoin = true; render(true); } // only a reloaded show rejoins by itself; a new one waits for the name
  else if (code && name) { join(); } else render(true);
}

function rebusHtml(spec: string) {
  return spec.split('/').map(l => l.trim() === '___' ? '<hr>' : `<div>${l.includes('|') ? l.split('|').map(esc).join('<span class="sep">|</span>') : esc(l).replace(/ {3}/g, '&emsp;&emsp;')}</div>`).join('');
}
function ordinal(n: number) { const s = ['th', 'st', 'nd', 'rd'], v = n % 100; return n + (s[(v - 20) % 10] || s[v] || s[0]); }
