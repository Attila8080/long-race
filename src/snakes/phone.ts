// Dad's Snakes and Ladders on the phone: your die, your jokers, the questions, a little copy of the board,
// and Dad's 8-bit head popping up (with his voice when it's about you).
// Joining and reconnecting work exactly as in Quiz Race and 1000 to 1.

import { Sure, holdTaps } from '../steady';
import { RelayClient, relayUrl, newRid, cleanCode, CODE_LEN, CODE_ALPHABET } from '../net/relay';
import type { ToHost, ToPhone, HostApi } from './host';
import { esc } from './host';
import { State, Player, list, current, wording, JOKERS, COLORS, COLOR_NAMES, MAX_PLAYERS, TIMES, SKILLS, walk, LADDERS, SNAKES, squareKind, standings, MAX_HAND, SIZE, type Joker, type Change } from './engine';
import qrcode from 'qrcode-generator';
import { artFile } from './art';
import { unlock, sfx, voice, preload, hasAudio, playMusic } from './audio';
import { drawBoard, drawTokens } from './board';
import { lineFor, allVoiceIds, faceAt, faceLength, drawFace, faceImg, talkFor, FACE_W, FACE_H } from './dad';
import { follow, nameFromUrl, handName, rememberName, switchCardPhone, myName, joinedAs, gameGone, codeWords } from '../handoff';
import { doorHtml, type OpenSeat } from '../seat';
import { linkNote, linkWords } from '../linknote';
import { kickHtml } from '../kick';
import { PACKS, packOf, words } from '../pack';
import { Renderer } from './render';
import { oldBoard, speakerFoot, OLD_ACTS } from '../party/older';
const DIR = 'snakes/'; // this game's folder

const RID = 'snakes.rid', NAME = 'snakes.name';

/** The phone controller. With host, this phone also runs the game (no TV needed) and shows the host's controls. */
export function startPhone(codeFromUrl: string, host?: HostApi) {
  document.body.className = 'phone sphone';
  const bg = artFile('L2_phonebg');
  if (bg) document.body.style.background = `linear-gradient(rgba(10,30,24,.55),rgba(10,24,30,.85)),url(${bg}) center top/cover no-repeat,#0f2a22`;
  const app = document.createElement('div'); app.id = 'app'; document.body.appendChild(app);
  const status = document.createElement('div'); status.className = 'status'; status.hidden = true; document.body.appendChild(status);
  // the little board and Dad's head live outside the screen's HTML so redrawing the screen doesn't restart them
  const mini = document.createElement('canvas'); mini.className = 'mini';
  const face = document.createElement('canvas'); face.className = 'face'; face.width = FACE_W * 6; face.height = FACE_H * 6;

  const rid = localStorage.getItem(RID) || newRid(); localStorage.setItem(RID, rid);
  let name = myName() || localStorage.getItem(NAME) || localStorage.getItem('longrace.name') || '';
  // coming from another game with everyone: the name comes along
  const carried = host ? handName() : nameFromUrl(); if (carried) { name = carried; localStorage.setItem(NAME, name); }
  let code = cleanCode(codeFromUrl);
  let s: State | null = null, offset = 0, client: RelayClient | null = null, joined = false, error = '', lastKey = '';
  let jmode: '' | 'pick' | 'swap' = '', sentTurn = '', answered = -1;
  let door: OpenSeat[] | null = null; // the seats a latecomer can have, while this phone hasn't one
  linkNote(status, () => client);
  const url = relayUrl(location.search);
  const me = (): Player | undefined => (s ? s.players[rid] : undefined);
  const send = (m: ToHost) => client?.send(m);
  const hostNow = () => Date.now() + offset;
  let wantJoin = false, hostTick = '';
  // no TV: the board, with everything a TV would show on it, stays at the top of this phone
  let tv = true; // the host says whether a big screen shows the game
  const show = new Renderer(document.createElement('canvas'), () => ({ s: s!, code: '', joinUrl: '', netError: '', offset }));
  const top = oldBoard<State>(app, {
    tv: show, onto: g => { show.g = g; }, rid, now: hostNow, loud: !!host, hush: () => playMusic(''),
    busy: () => !!s && s.phase.k === 'quiz' && !!app.querySelector('[data-a=ans]'),
    crop: (st, me) => (me.busy || switchOpen || ending ? null : st.phase.k === 'over' ? [0, 0, 1920, 1080] : [6, 50, 1074, 980]),
  });
  /** this phone is making the TV's sounds, so it leaves out its own copies of them */
  const loud = () => top.on && top.speaker;
  if (host) {
    host.onChange = () => {
      if (host.code && code !== host.code) { code = host.code; codeFromUrl = code; }
      if (wantJoin && host.code && !client) { wantJoin = false; join(); }
      const k = host.code + host.netError + host.s.v; if (k !== hostTick) { hostTick = k; render(); }
    };
  }

  // a throw, a joker or an answer the host didn't hear is sent again, for as long as the game stands where it stood
  const sure = new Sure<ToHost>(send, () => joined && !!client?.connected, () => send({ t: 'hello', rid, name }));
  const spot = () => { const ph: any = s!.phase; return [ph.k, s!.turn.pid, s!.turn.again, s!.qn, ph.at, ph.changed, me()?.jokers].join(); };
  const act = (m: ToHost) => { const at = s ? spot() : ''; sure.do(m, () => !!s && spot() === at && !(s.phase.k === 'quiz' && s.phase.answers[rid])); };
  function join() {
    if (!url) { error = 'This game has no server address yet.'; render(true); return; }
    joinedAs(name, host ? '' : code); keepAwake();
    client?.close();
    const c = new RelayClient(url); client = c;
    c.onEvent = e => {
      switch (e.k) {
        case 'welcome': joined = true; error = ''; status.hidden = true; send({ t: 'hello', rid, name }); sfx('join'); break;
        case 'host': send({ t: 'hello', rid, name }); status.hidden = true; break;
        case 'gone': if (e.id === c.host) { status.textContent = tv ? 'Waiting for the TV…' : "Waiting for the host's phone…"; status.hidden = false; } break;
        case 'down': status.textContent = linkWords(e.why, tv); status.hidden = false; break;
        case 'error': error = codeWords(e.msg); if (/No room|closed|not valid|full|left the game|Removed/.test(e.msg)) { joined = false; s = null; door = null; c.close(); if (!host && /No room|not valid/.test(e.msg)) { gameGone(code); code = ''; } } render(true); break;
        case 'msg': {
          const m = e.d as ToPhone; if (!m) break;
          if (!host && follow(m, 'phone', name)) { c.close(); client = null; return; } // the host moved everyone to another game
          if (m.t === 'wait') { door = m.seats || []; s = null; render(true); break; }
          if (m.t === 'full') { error = `This game is full (${MAX_PLAYERS} players).`; joined = false; s = null; c.close(); render(true); break; }
          if (m.t === 'state' && m.s && door && !m.s.players[rid]) break; // still at the door
          if (m.t === 'state' && m.s) {
            if ((m.s as any).game !== 'snakes') { error = 'That code is for a different game.'; joined = false; s = null; c.close(); render(true); break; }
            const tvNow = m.tv !== false, changed = tvNow !== tv; tv = tvNow;
            if (!s || m.s.v >= s.v || m.s.v < s.v - 500) { s = m.s; door = null; offset = m.now - Date.now(); sure.check(); render(changed); } else if (changed) render(true);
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
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') { client?.wake(); keepAwake(); } });
  addEventListener('pageshow', () => client?.wake());
  let lock: any = null;
  async function keepAwake() { try { if ('wakeLock' in navigator && !lock) { lock = await (navigator as any).wakeLock.request('screen'); lock.addEventListener('release', () => { lock = null; }); } } catch { /* not allowed yet */ } }

  // ---------- sounds and Dad's voice on this phone ----------
  let soundReady = false, heard = '', dadHeard = 0;
  const talkMs = new Map<number, number>();
  function soundOn() { unlock(); if (!soundReady) { soundReady = true; preload(allVoiceIds().filter(hasAudio)); } }
  function sounds() {
    const p = me(); if (!s || !p) return;
    const ph = s.phase, key = ph.k + ':' + s.turn.pid + ':' + ((ph as any).until || '');
    if (key !== heard) {
      const was = heard.split(':'); heard = key;
      const mine = s.turn.pid === rid;
      if (ph.k === 'turn' && mine && (was[0] !== 'turn' || was[1] !== rid)) { if (!loud()) sfx('turn'); try { navigator.vibrate?.(200); } catch { /* */ } }
      if (ph.k === 'rolled' && mine && !loud()) sfx('roll');
      if (ph.k === 'move' && mine && ph.slide && !loud()) setTimeout(() => sfx(ph.slide!.kind === 'ladder' ? 'ladder' : 'snake'), ph.path.length * 280);
      if (ph.k === 'reveal' && !loud()) sfx(ph.right.includes(rid) ? 'right' : 'wrong');
      if (ph.k === 'over' && ph.winner === rid && !loud()) sfx('win');
    }
    const d = s.dad;
    if (d && d.n !== dadHeard) {
      dadHeard = d.n;
      const t = hostNow() - d.at, rx = lineFor(d.mood, d.pid + ':' + d.n, hasAudio);
      const speaker = d.pid === rid || (d.pid === '*' && (s.order[0] || list(s)[0]?.rid) === rid);
      let len = 0;
      if (speaker && t < 3000) len = voice(rx.voice, Math.max(0, 0.68 - t / 1000));
      talkMs.set(d.n, (len || talkFor(rx.text)) * 1000);
    }
  }
  function dadCard(): string {
    const d = s?.dad; if (!d || !s) return '';
    const rx = lineFor(d.mood, d.pid + ':' + d.n, hasAudio), talk = talkMs.get(d.n) || talkFor(rx.text) * 1000;
    if (hostNow() - d.at > faceLength(talk) + 1500) return '';
    const who = d.pid === rid ? '' : d.pid === '*' ? '' : s.players[d.pid]?.name || '';
    return `<div class="dad ${d.mood}">${rx.face ? '<div id="facewrap"></div>' : `<span class="emoji">${rx.emoji}</span>`}<div class="bubble">${who ? `<small>To ${esc(who)}:</small>` : ''}${esc(rx.text)}</div></div>`;
  }

  // ---------- screens ----------
  // the host phone can move everyone to another game
  let switchOpen = false, kickAsk = '';
  function withSwitch(v: { key: string; body: string }) {
    if (!host || !joined || !s) return v;
    return { key: v.key + '|s' + switchOpen, body: v.body + (switchOpen ? switchCardPhone(DIR) : '<p class="foot"><button data-a="h-switch">Switch game</button></p>') };
  }
  const pressing = holdTaps(app, () => render());
  function render(force = false) {
    const ni = document.getElementById('name') as HTMLInputElement | null; if (ni) name = ni.value.slice(0, 16);
    top.show(joined && s ? s as any : null, !tv && joined); sounds(); board = top.on ? whereLine() : LITTLE;
    const v = withSwitch(withEnd(screen())), dc = s && s.phase.k !== 'lobby' && joined ? dadCard() : '';
    if (joined && s) v.body += speakerFoot(top);
    const k = v.key + '|' + (dc ? s!.dad!.n : '') + (top.on ? 'b' + top.speaker + s!.order.map(id => s!.players[id]?.pos) : '');
    if (!force && k === lastKey) { tick(); return; }
    if (!force && pressing()) { tick(); return; }
    if (!force && document.activeElement?.tagName === 'INPUT' && app.contains(document.activeElement)) { tick(); return; }
    lastKey = k;
    app.innerHTML = v.body.replace('<!--DAD-->', dc);
    top.acting(app, OLD_ACTS);
    document.getElementById('miniwrap')?.appendChild(mini);
    document.getElementById('facewrap')?.appendChild(face);
    tick();
  }
  function tick() {
    for (const el of app.querySelectorAll<HTMLElement>('[data-until]')) {
      const left = Math.max(0, Math.ceil((+el.dataset.until! - hostNow()) / 1000));
      el.textContent = el.dataset.fmt!.replace('{s}', String(left)); el.classList.toggle('low', left <= 3);
    }
  }
  setInterval(() => render(), 250);
  // the little board and Dad's head, every frame
  const loop = () => {
    requestAnimationFrame(loop);
    if (!s) return;
    if (mini.isConnected) {
      const dpr = Math.min(2, devicePixelRatio || 1), w = mini.clientWidth || 300;
      if (mini.width !== Math.round(w * dpr)) { mini.width = Math.round(w * dpr); mini.height = Math.round(w * dpr); }
      const g = mini.getContext('2d')!, size = mini.width / 1.13, x = mini.width - size - 2, y = 2;
      g.clearRect(0, 0, mini.width, mini.height);
      drawBoard(g, x, y, size, 1);
      drawTokens(g, s, x, y, size, hostNow(), rid);
    }
    if (face.isConnected && s.dad) {
      const d = s.dad, rx = lineFor(d.mood, d.pid + ':' + d.n, hasAudio), talk = talkMs.get(d.n) || talkFor(rx.text) * 1000;
      const f = faceAt(hostNow() - d.at, talk), g = face.getContext('2d')!;
      g.clearRect(0, 0, face.width, face.height);
      if (rx.face) drawFace(g, faceImg(rx.face), 0, 0, face.width, face.height, f.size, f.res, f.talking ? Math.sin(performance.now() / 90) * 0.05 : 0);
    }
  };
  requestAnimationFrame(loop);

  function bar(p: Player) {
    const ph = s!.phase.k;
    return `<div class="sbar" style="--c:${COLORS[p.color]}"><i class="sdot">${esc(p.name.slice(0, 1).toUpperCase())}</i><b>${esc(p.name)}</b><span>${ph === 'lobby' ? '' : p.pos ? 'Square ' + p.pos : 'At the start'}</span></div>`;
  }
  function hand(p: Player, live: boolean) {
    if (!p.jokers.length) return `<p class="hint center">No jokers yet. Land on a ★, or earn 3 🧠 brains with right answers. ${brains(p)}</p>`;
    return `<div class="hand">${p.jokers.map(j => `<div class="jk ${live && JOKERS[j].when === 'before' ? 'live' : ''}"><i>${JOKERS[j].icon}</i><b>${JOKERS[j].name}</b></div>`).join('')}</div><p class="hint center">${p.jokers.length} of ${MAX_HAND} jokers ${brains(p)}</p>`;
  }
  const brains = (p: Player) => `· 🧠 ${p.brains} of 3`;
  const LITTLE = '<div id="miniwrap" class="miniwrap"></div>'; let board = LITTLE;

  /** who is where, in one line: on a TV this is beside the board */
  const whereLine = () => `<p class="sub">${s!.order.filter(id => s!.players[id]).sort((a, b) => s!.players[b].pos - s!.players[a].pos).map(id => { const p = s!.players[id]; return `<span style="white-space:nowrap"><i style="display:inline-block;width:.7em;height:.7em;border-radius:50%;background:${COLORS[p.color]}"></i> ${esc(p.name)} ${p.pos || 'start'}</span>`; }).join(' · ')}</p>`;
  function screen(): { key: string; body: string } {
    if (joined && !s && door) return { key: 'door' + JSON.stringify(door), body: doorHtml(door) };
    if (!joined || !s) {
      const needCode = !host && (!codeFromUrl || !!error);
      const busy = (!!client && !error) || wantJoin;
      return {
        key: 'join' + error + joined + (needCode ? code : '') + busy + (host ? host.netError : ''),
        body: `<div class="title"><h1 class="stitle">Dad's Snakes<br>&amp; Ladders</h1><p>${host ? 'Host a game on this phone' : 'Up to 8 players · first to 100 wins'}</p></div>
        <div class="card">
          ${needCode ? `<label class="fld">Room code: tap the letters on the TV or the host's phone</label>
            <div class="codebox">${Array.from({ length: CODE_LEN }, (_, i) => `<i class="${i === code.length ? 'cur' : ''}">${code[i] || ''}</i>`).join('')}</div>
            <div class="letters">${CODE_ALPHABET.split('').map(ch => `<button class="lt" data-a="letter" data-l="${ch}">${ch}</button>`).join('')}<button class="lt del" data-a="del">⌫</button></div>` : ''}
          <label class="fld" for="name" style="margin-top:12px">Your name</label>
          <input id="name" class="inp" maxlength="16" autocomplete="off" value="${esc(name)}" placeholder="e.g. Grandma">
        </div>
        ${error ? `<p class="err">${esc(error)}</p>` : ''}
        ${host && host.netError && !host.code ? `<p class="err">${esc(host.netError)}</p>` : ''}
        <button class="big" data-a="join" ${busy ? 'disabled' : ''}>${busy ? (host ? 'Setting up the board…' : 'Joining…') : host ? 'Set up the board' : 'Join the game'}</button>
        <p class="foot keep">${host ? 'This phone runs the game, so keep it on and on this page. A TV is optional.' : 'Keep this page open. Your phone is your die. The board is on the TV, or on here if there is no TV.'}</p>`,
      };
    }
    const p = me();
    if (!p) return { key: 'wait', body: `<div class="watch"><p>Saying hello…</p></div>` };
    const ph = s.phase, cur = current(s), mine = s.turn.pid === rid;
    if (ph.k !== 'turn') jmode = '';
    switch (ph.k) {
      case 'lobby': return {
        key: 'lobby' + p.color + list(s).length + p.name + (host ? hostKey() : ''),
        body: bar(p) + (host ? hostPanel() + '<button class="big" data-a="start">Start the game<small>Everyone in? Off we go!</small></button>' : '') + `
          <div class="card center"><div class="bigtok" style="--c:${COLORS[p.color]}">${esc(p.name.slice(0, 1).toUpperCase())}</div><p class="prompt">You're the ${COLOR_NAMES[p.color].toLowerCase()} counter</p>
          <button class="big alt toggle" data-a="color">${words('Change colour', s!.settings.pack)}</button></div>${host ? '' : '<p class="foot"><button data-a="rename">Change name</button></p>'}
          <div class="card rules"><b>How it works</b>
          <p>Take turns to throw the die on your phone. Ladders take you up, snakes bring you down. A 6 gives you another go. First to square 100 wins, but you need the exact number (or a ladder) to get there. Throw too many and you choose: stay where you are, or count forward to 100 and back.</p>
          <p><b>?</b> squares ask everyone a question: whoever landed there goes forward 3 if right, back 3 if wrong. Everyone else who gets it right earns a 🧠 brain. 3 brains buy a joker.</p>
          <p><b>★</b> squares give you a joker. <b>!</b> squares are one of Dad's surprises.</p>
          <p>Jokers: ${(Object.keys(JOKERS) as Joker[]).map(j => `${JOKERS[j].icon} ${JOKERS[j].name}`).join(', ')}.</p></div>
          ${host ? '' : '<p class="hint center">Waiting for the host to start the game…</p>'}${menuLink()}<p class="foot">${list(s).length} of ${MAX_PLAYERS} players. ${host ? 'Only you can start.' : 'The host starts the game.'}</p>`,
      };
      case 'intro': return { key: 'intro', body: bar(p) + `<div class="prompt huge">Get ready!</div><p class="sub lg">${s.order[0] === rid ? "You're first." : `${esc(s.players[s.order[0]]?.name || '')} goes first.`} Find your counter on the board.</p><!--DAD-->${board}` };
      case 'turn': {
        if (!mine || !cur) return { key: 'turn-' + s.turn.pid + p.jokers.join(), body: bar(p) + `<p class="whose" style="--c:${COLORS[cur?.color || 0]}">${esc(cur?.name || '')}'s turn</p><!--DAD-->${board}${hand(p, false)}` };
        if (sentTurn === key(s)) return { key: 'sent' + sentTurn, body: bar(p) + `<div class="prompt huge">🎲</div>${board}` };
        const before = p.jokers.filter(j => JOKERS[j].when === 'before');
        if (jmode === 'pick') return { key: 'pick' + key(s), body: bar(p) + `<div class="prompt">🎯 Choose your number</div>
          <div class="pickn">${[1, 2, 3, 4, 5, 6].map(n => `<button data-a="picked" data-n="${n}">${n}<small>${hintFor(p.pos, n)}</small></button>`).join('')}</div>
          <button class="big alt toggle" data-a="jcancel">Back</button>${board}` };
        if (jmode === 'swap') return { key: 'swap' + key(s), body: bar(p) + `<div class="prompt">🔀 Swap places with…</div>
          <div class="opts">${standings(s).filter(x => x.rid !== rid).map(x => `<button class="opt" data-a="swapto" data-r="${esc(x.rid)}"><i style="background:${COLORS[x.color]}"></i>${esc(x.name)}<span class="tag">square ${x.pos || 'start'}</span></button>`).join('')}</div>
          <button class="big alt toggle" data-a="jcancel">Back</button>${board}` };
        return { key: 'myturn' + key(s) + p.jokers.join(), body: bar(p) + `<div class="prompt huge">Your turn!</div>
          <button class="big rollbtn" data-a="roll">🎲 Throw the die</button>
          ${before.length ? `<div class="jplay">${[...new Set(before)].map(j => `<button class="big alt" data-a="j-${j}">${JOKERS[j].icon} ${JOKERS[j].name}<small>${JOKERS[j].how}</small></button>`).join('')}</div>` : ''}
          <p class="sub"><span data-until="${ph.until}" data-fmt="{s}s, then it throws for you"></span></p>${board}${hand(p, true)}` };
      }
      case 'rolled': {
        const what = `${ph.how === 'pick' ? 'chose' : 'threw'} <b>${ph.dice.join(' + ')}</b>${ph.dice.length > 1 ? ` = <b>${ph.dice.reduce((a, b) => a + b, 0)}</b>` : ''}${ph.changed === 'up' || ph.changed === 'down' ? `, nudged to <b>${ph.total}</b>` : ''}`;
        if (!mine || !cur) return { key: 'rolled-other' + s.v, body: bar(p) + `<p class="whose" style="--c:${COLORS[cur?.color || 0]}">${esc(cur?.name || '')} ${what}</p><!--DAD-->${board}${hand(p, false)}` };
        if (!ph.canChange) return { key: 'rolled-me' + ph.total + ph.changed, body: bar(p) + `<div class="prompt huge">${dieFace(ph.total)}</div><p class="sub lg">You ${what}: ${hintFor(p.pos, ph.total, true)}</p>${board}` };
        const has = (j: Joker) => p.jokers.includes(j), need = SIZE - p.pos;
        const main = ph.over
          ? `<p class="sub lg">You need exactly <b>${need}</b> to reach 100. Your choice:</p>
             <div class="row2"><button class="big" data-a="stay">✋ Stay on ${p.pos}<small>Wait for a ${need}</small></button><button class="big alt" data-a="bounce">↩️ Count on and back<small>${hintFor(p.pos, ph.total)}</small></button></div>`
          : `<button class="big" data-a="keep">Keep ${ph.total}</button>`;
        return { key: 'change' + ph.total + ph.changed + ph.at + p.jokers.join(), body: bar(p) + `<div class="prompt huge">${dieFace(ph.total)}</div><p class="sub lg">You ${what}${ph.over ? '' : ': ' + hintFor(p.pos, ph.total, true)}</p>
          ${main}
          ${has('nudge') ? `<div class="row2"><button class="big alt" data-a="down" ${ph.total <= 1 ? 'disabled' : ''}>± Make it ${ph.total - 1}<small>${ph.total > 1 ? hintFor(p.pos, ph.total - 1) : ''}</small></button><button class="big alt" data-a="up">± Make it ${ph.total + 1}<small>${hintFor(p.pos, ph.total + 1)}</small></button></div>` : ''}
          ${has('reroll') ? '<button class="big alt" data-a="reroll">🔁 Throw again<small>You must take the new throw</small></button>' : ''}
          <p class="sub"><span data-until="${ph.until}" data-fmt="${ph.over ? '{s}s, then it picks the better one for you' : '{s}s, then it keeps ' + ph.total}"></span></p>${board}` };
      }
      case 'move': return { key: 'move' + ph.started, body: bar(p) + `<p class="whose" style="--c:${COLORS[cur?.color || 0]}">${mine ? 'You' : esc(cur?.name || '')}: ${ph.from || 'start'} → ${ph.path[ph.path.length - 1] || ph.from}${ph.slide ? (ph.slide.kind === 'ladder' ? ` 🪜 up to ${ph.slide.to}` : ` 🐍 down to ${ph.slide.to}`) : ph.shielded ? ' 🛡️ shield!' : ''}</p><!--DAD-->${board}` };
      case 'note': return { key: 'note' + ph.until, body: bar(p) + `<div class="note"><i>${ph.icon}</i><p>${esc(ph.text)}</p></div><!--DAD-->${board}${hand(p, false)}` };
      case 'quiz': {
        const q = wording(s!, ph.q), done = !!ph.answers[rid] || answered === ph.n;
        const stake = mine ? 'Right: forward 3. Wrong: back 3.' : `For ${esc(cur?.name || '')}'s square. You can win a 🧠 brain.`;
        if (done) return { key: 'q-done' + ph.n, body: bar(p) + `<div class="locked">✓ Locked in</div><p class="sub lg">${stake}</p><p class="sub"><span data-until="${ph.until}" data-fmt="{s}s left"></span></p>${board}` };
        return { key: 'q' + ph.n, body: bar(p) + `<p class="sub">${stake} · <span data-until="${ph.until}" data-fmt="{s}s"></span></p><div class="q">${esc(q.q)}</div>
          <div class="opts">${q.a.map((a, i) => `<button class="opt" data-a="ans" data-n="${i}"><i>${'ABCD'[i]}</i>${esc(a)}</button>`).join('')}</div>` };
      }
      case 'reveal': {
        const q = wording(s!, ph.q), right = ph.right.includes(rid), had = !!ph.answers[rid];
        const head = right ? (mine ? '✅ Right! Forward 3' : ph.earned.includes(rid) ? '✅ Right! New joker!' : '✅ Right! +1 🧠') : !had ? '⏰ No answer' : '❌ Not this time';
        return { key: 'rev' + ph.n, body: bar(p) + `<div class="prompt huge">${head}</div><p class="sub lg">The answer: <b>${esc(q.a[q.ok])}</b></p>${!mine ? `<p class="sub">${esc(cur?.name || '')} ${ph.ok ? 'goes forward 3' : 'goes back 3'}</p>` : ''}<!--DAD-->${board}` };
      }
      case 'over': {
        const won = ph.winner === rid, place = standings(s).findIndex(x => x.rid === rid) + 1;
        return { key: 'over' + ph.winner, body: bar(p) + `<div class="prompt huge">${won ? '🏆 You won!' : `${esc(s.players[ph.winner]?.name || '')} won`}</div>
          ${won ? '' : `<p class="sub lg">You came ${ordinal(place)}, on square ${p.pos}</p>`}<p class="sub">${p.ladders} ladders · ${p.snakes} snakes · ${p.right} right answers</p><!--DAD-->${board}
          ${host ? '<button class="big" data-a="again">Play again</button>' : '<p class="hint center">The host picks what happens next.</p>'}${menuLink()}` };
      }
    }
  }
  /** the hosting phone can end the game part way through, after an "are you sure?" */
  let ending = false;
  function withEnd(v: { key: string; body: string }) {
    if (!host || !s || !joined || s.phase.k === 'lobby' || s.phase.k === 'over') { ending = false; return v; }
    if (ending) return { key: 'ending', body: `<div class="card center"><p class="prompt">End this game?</p><p class="sub">Everyone goes back to the lobby, and this game can't be picked up again.</p>
      <div class="row2"><button class="big alt" data-a="endno">Keep playing</button><button class="big" data-a="endyes">Yes, end it</button></div></div>` };
    return { key: v.key, body: v.body + '<p class="foot"><button data-a="end">End game</button></p>' };
  }
  function menuLink() { const r = new URLSearchParams(location.search).get('relay'); return `<a class="big alt othergame" href="../${r ? '?relay=' + encodeURIComponent(r) : ''}">Main menu<small>All the games</small></a>`; }
  const key = (st: State) => st.turn.pid + ':' + (st.phase as any).until;

  function hostKey() { const h = host!; return JSON.stringify(h.s.settings) + list(h.s).filter(x => x.bot).map(x => x.skill).join() + list(h.s).map(x => x.rid + x.name).join(',') + kickAsk + h.code; }
  function hostPanel() {
    const h = host!, st = h.s.settings, n = list(h.s).length, bots = list(h.s).filter(x => x.bot), people = list(h.s).filter(x => !x.bot && x.rid !== rid);
    const u = new URL(location.href); u.search = ''; u.searchParams.set('join', h.code);
    const rq = new URLSearchParams(location.search).get('relay'); if (rq) u.searchParams.set('relay', rq);
    let qr = '';
    try { const q = qrcode(0, 'M'); q.addData(u.toString()); q.make(); qr = q.createDataURL(6, 2); } catch { /* */ }
    const seg = (a: string, opts: { name: string; small?: string; v: number | boolean | string }[], cur: number | boolean | string) =>
      `<div class="seg">${opts.map(o => `<button class="${o.v === cur ? 'on' : ''}" data-a="${a}" data-v="${o.v}">${o.name}${o.small ? `<small>${o.small}</small>` : ''}</button>`).join('')}</div>`;
    return `<div class="card hostcard"><label class="fld">You're hosting. Others scan this or type the code.</label>
      <div class="hostjoin">${qr ? `<img src="${qr}" alt="QR code to join">` : ''}<div class="hcode">${esc(h.code)}</div></div>
      <label class="fld">Time for questions</label>${seg('h-time', TIMES.map((t, i) => ({ name: t.name, small: t.s + ' seconds', v: i })), st.time)}
      <label class="fld">Question pack</label>${seg('h-pack', PACKS.map(p => ({ name: p.name, v: p.v })), packOf(st.pack))}
      <label class="fld">Jokers to start with</label>${seg('h-jokers', [0, 1, 2].map(v => ({ name: String(v), v })), st.jokers)}
      <label class="fld">Dad's head and commentary</label>${seg('h-dad', [{ name: 'On', v: true }, { name: 'Off', v: false }], st.dad !== false)}
      <label class="fld">Computer players</label>
      <div class="seg"><button data-a="h-nobot" ${bots.length ? '' : 'disabled'}>− Remove</button><span class="cnt">${bots.length}</span><button data-a="h-bot" ${n < MAX_PLAYERS ? '' : 'disabled'}>+ Add</button></div>
      ${bots.length ? `<p class="hint">Tap a computer to change how good it is at questions.</p><div class="seg wrap">${bots.map(b => `<button data-a="h-botskill" data-v="${esc(b.rid)}">${esc(b.name)}<small>${SKILLS[b.skill].name}</small></button>`).join('')}</div>` : ''}
      ${people.length ? `<label class="fld">Remove a player</label><div class="seg wrap kick">${kickHtml(people, kickAsk, '', 'h-')}</div>` : ''}
      <p class="hint">Keep this phone on and on this page. A TV is optional: open the game on it and choose "Show a phone's game here".</p></div>`;
  }

  // ---------- input ----------
  app.addEventListener('click', e => {
    const b = (e.target as HTMLElement).closest('button') as HTMLButtonElement | null;
    if (!b || b.disabled) return;
    keepAwake(); soundOn();
    const n = +(b.dataset.n || 0);
    switch (b.dataset.a) {
      case 'speaker': top.setSpeaker(!top.speaker); render(true); return;
      case 'h-switch': switchOpen = !switchOpen; render(true); return;
      case 'switchno': switchOpen = false; render(true); return;
      case 'switch': rememberName(name); host?.switchTo(b.dataset.v || ''); return;
      case 'h-time': host?.act('time', +b.dataset.v!); return;
      case 'h-jokers': host?.act('jokers', +b.dataset.v!); return;
      case 'h-pack': host?.act('pack', b.dataset.v); return;
      case 'h-dad': host?.act('dad', b.dataset.v === 'true'); return;
      case 'h-bot': host?.act('bot'); return;
      case 'h-nobot': host?.act('nobot'); return;
      case 'h-botskill': host?.act('botskill', b.dataset.v); return;
      case 'h-kick': kickAsk = b.dataset.r || ''; render(true); return;
      case 'h-kickno': kickAsk = ''; render(true); return;
      case 'h-kickyes': kickAsk = ''; host?.kick(b.dataset.r || ''); render(true); return;
      case 'end': ending = true; render(true); return;
      case 'endno': ending = false; render(true); return;
      case 'endyes': ending = false; host?.act('end'); render(true); return;
      case 'join': {
        name = ((document.getElementById('name') as HTMLInputElement | null)?.value || name).trim().slice(0, 16);
        if (!name) { error = 'Type your name first'; render(true); return; }
        localStorage.setItem(NAME, name); error = '';
        if (host) { if (host.code) { code = host.code; join(); } else { wantJoin = true; render(true); } return; }
        if (code.length !== CODE_LEN) { error = 'The room code has ' + CODE_LEN + ' letters'; render(true); return; }
        join(); return;
      }
      case 'rename': joined = false; client?.close(); client = null; s = null; codeFromUrl = code; render(true); return;
      case 'take': send({ t: 'take', rid: b.dataset.r || '' }); return;
      case 'letter': if (code.length < CODE_LEN) code += b.dataset.l; error = ''; render(true); return;
      case 'del': code = code.slice(0, -1); render(true); return;
      case 'color': send({ t: 'color' }); break;
      // only the host (or the TV) starts the game or plays again
      case 'start': host?.act('start'); return;
      case 'again': host?.act('again'); return;
      case 'roll': if (s) sentTurn = key(s); sfx('tap'); act({ t: 'roll' }); render(true); return;
      case 'j-double': if (s) sentTurn = key(s); sfx('tap'); act({ t: 'roll', j: 'double' }); render(true); return;
      case 'j-pick': jmode = 'pick'; render(true); return;
      case 'j-swap': jmode = 'swap'; render(true); return;
      case 'jcancel': jmode = ''; render(true); return;
      case 'picked': if (s) sentTurn = key(s); jmode = ''; act({ t: 'roll', j: 'pick', n }); render(true); return;
      case 'swapto': if (s) sentTurn = key(s); jmode = ''; act({ t: 'swap', to: b.dataset.r || '' }); render(true); return;
      case 'keep': case 'up': case 'down': case 'reroll': case 'stay': case 'bounce': sfx('tap'); act({ t: 'change', c: b.dataset.a as Change }); break;
      case 'ans': if (s && s.phase.k === 'quiz') { answered = s.phase.n; sfx('tap'); act({ t: 'ans', n: s.phase.n, v: n }); render(true); } return;
      default: return;
    }
    b.disabled = true;
  });
  app.addEventListener('keydown', e => { if (e.key === 'Enter' && (e.target as HTMLElement).tagName === 'INPUT') (app.querySelector('[data-a=join]') as HTMLButtonElement)?.click(); });

  /** what a throw of n from pos would do, in a few words */
  function hintFor(pos: number, n: number, long = false): string {
    if (!s) return '';
    const path = walk(pos, n), end = path.length ? path[path.length - 1] : pos;
    if (end >= 100) return long ? 'That wins it! 🏆' : '🏆 win!';
    if (LADDERS[end]) return long ? `a ladder up to ${LADDERS[end]}! 🪜` : `🪜 to ${LADDERS[end]}`;
    if (SNAKES[end]) return long ? `a snake down to ${SNAKES[end]}! 🐍${me()?.jokers.includes('shield') ? ' (your shield will save you)' : ''}` : `🐍 to ${SNAKES[end]}`;
    const k = squareKind(end);
    return (long ? 'to square ' : '') + end + (k === 'question' ? ' ❓' : k === 'joker' ? ' ★' : k === 'event' ? ' ❗' : '');
  }

  if (host) { if (name && host.resumed) wantJoin = true; render(true); } // only a reloaded game rejoins by itself; a new one waits for the name
  else if (code.length === CODE_LEN && name) join(); else render(true);
}

function dieFace(n: number) { return `<span class="die">${n}</span>`; }
function ordinal(n: number) { const s = ['th', 'st', 'nd', 'rd'], v = n % 100; return n + (s[(v - 20) % 10] || s[v] || s[0]); }
