// Quiz Race on the phone: one big question at a time, big buttons, no swiping, no rush.
// Joining, reconnecting, friends and invites work exactly as in the board game's phone (src/play/main.ts).

import { Sure, holdTaps } from '../steady';
import { RelayClient, relayUrl, newRid, cleanCode, cleanName, CODE_LEN, CODE_ALPHABET } from '../net/relay';
import type { ToHost, ToPhone } from './proto';
import { State, Racer, PACES, roundInfo, racers, places, correctAnswerText, MAX_PLAYERS } from './engine';
import { QUIZ, GUESS, ORDER, CROWD, RACERS } from './content';
import { PhoneFriends } from '../play/friends-ui';
import type { HostApi } from './host';
import { LENGTHS, courseLength, BOT_SKILL, LEVELS } from './engine';
import { menuHref, siteRoot } from '../tvlock';
import { follow, nameFromUrl, handName, rememberName, switchCardPhone, dirOf, myName, joinedAs, gameGone, codeWords } from '../handoff';
import { doorHtml, type OpenSeat } from '../seat';
import { linkNote, linkWords } from '../linknote';
import qrcode from 'qrcode-generator';
import { artFile } from './art';
import { xUnlock, xVolumes, xMusic, xSfx, xJingle, xVoice, xPreload, hasAudio } from './xmas-audio';
import { AudioSettings, saveAudio } from '../host/audio';
import { kickHtml } from '../kick';
import { PACKS, packOf, packName, words } from '../pack';
import { Reaction, lineFor, revealMood, verdict, allVoiceIds } from './dad';
import { QuizRenderer } from './render';
import { oldBoard, speakerFoot, OLD_ACTS } from '../party/older';

const RID = 'longrace.rid', NAME = 'longrace.name';
const LETTERS = 'ABCD';

/** The phone controller. With host, this phone also runs the game (no TV needed) and shows the host's controls. */
export function startQuizPhone(codeFromUrl: string, host?: HostApi) {
  document.body.className = 'phone quizphone';
  const bg = artFile('Q6_phonebg'); // Leonardo phone background, darkened so the text stays readable
  if (bg) document.body.style.background = `linear-gradient(rgba(14,26,51,.55),rgba(14,26,51,.8)),url(${bg}) center top/cover no-repeat,#0E1A33`;
  const app = document.createElement('div'); app.id = 'app'; document.body.appendChild(app);
  const status = document.createElement('div'); status.className = 'status'; status.hidden = true; document.body.appendChild(status);

  const rid = localStorage.getItem(RID) || newRid(); localStorage.setItem(RID, rid);
  let name = myName() || localStorage.getItem(NAME) || localStorage.getItem('brinkline.name') || '';
  // coming from another game with everyone: the name comes along
  const carried = host ? handName() : nameFromUrl(); if (carried) { name = carried; localStorage.setItem(NAME, name); }
  let code = cleanCode(codeFromUrl);
  let s: State | null = null, offset = 0;
  let client: RelayClient | null = null;
  let error = '';
  let joined = false;
  let tv = true; // the host says whether a big screen shows the race; without one, this phone does
  let lastKey = '';
  // what this phone is putting together before it sends it
  let draftRound = -1, digits = '', orderPick: number[] = [], sent: any = undefined;
  let door: OpenSeat[] | null = null; // the seats a latecomer can have, while this phone hasn't one
  linkNote(status, () => client);
  const url = relayUrl(location.search);
  const fr: PhoneFriends | null = url ? new PhoneFriends(url, {
    name: () => name,
    room: () => (joined && client ? code : ''),
    inLobby: () => joined && !!s && s.phase.k === 'lobby',
    join: room => { code = cleanCode(room); if (!name) name = 'Player'; localStorage.setItem(NAME, name); joined = false; s = null; error = ''; join(); },
    redraw: () => render(),
  }) : null;

  // hosting on this phone: join our own room as soon as it is open
  let kickAsk = '';
  let switchOpen = false, wantJoin = false, famMsg = '', hostTick = '', bye = false, optsOpen = false, endAsk = false;
  if (host) {
    host.onChange = () => {
      if (host.code && code !== host.code) { code = host.code; codeFromUrl = code; }
      if (wantJoin && host.code && !client) { wantJoin = false; join(); }
      const k = host.code + host.netError + host.s.v; if (k !== hostTick) { hostTick = k; render(); }
    };
  }
  const hostNow = () => Date.now() + offset;
  const me = (): Racer | undefined => (s ? s.players[rid] : undefined);
  const send = (m: ToHost) => client?.send(m);

  // ---------- sound on this phone: its own jingle, effects, and Dad's voice ----------
  let soundReady = false, heard = '', tickHeard = -1;
  const bad: Record<number, boolean> = {}; // rounds that went badly for this player, for Dad's despair
  function soundOn() {
    xUnlock();
    if (!soundReady) { soundReady = true; xPreload(allVoiceIds().filter(hasAudio)); }
  }
  // Dad's head: grows from a dot and sharpens from big chunky blocks to the full 8-bit sprite at the same time
  // (like old Amiga/C64 sprite scaling), wobbles while he talks, then shrinks and blurs back into blocks
  let faceCls = '', faceTimers: ReturnType<typeof setTimeout>[] = [], faceAnim = 0;
  const faceImgs = new Map<string, HTMLImageElement>();
  const FACE_W = 36, FACE_H = 48, FACE_PX = 7; // the sprite's own pixels, and backing pixels per sprite pixel
  const IN_STEPS: [number, number][] = [[.2, 2], [.3, 3], [.4, 4], [.52, 6], [.64, 8], [.76, 12], [.88, 18], [1, 36]]; // [size, sprite width]
  const OUT_STEPS: [number, number][] = [[.92, 24], [.8, 18], [.68, 12], [.56, 9], [.5, 12], [.5, 36]];
  const REST = .5;
  function faceImg(src: string) {
    let im = faceImgs.get(src);
    if (!im) { im = new Image(); im.src = src; faceImgs.set(src, im); }
    return im;
  }
  function drawFace(cv: HTMLCanvasElement, im: HTMLImageElement, size: number, res: number) {
    const g = cv.getContext('2d'); if (!g || !im.naturalWidth) return;
    const w = Math.max(1, Math.round(res)), h = Math.max(1, Math.round(res * FACE_H / FACE_W));
    const lo = document.createElement('canvas'); lo.width = w; lo.height = h;
    const lg = lo.getContext('2d')!; lg.imageSmoothingEnabled = true; lg.imageSmoothingQuality = 'high'; lg.drawImage(im, 0, 0, w, h); // average into big blocks
    g.clearRect(0, 0, cv.width, cv.height); g.imageSmoothingEnabled = false;
    const dw = cv.width * size, dh = cv.height * size;
    g.drawImage(lo, (cv.width - dw) / 2, (cv.height - dh) / 2, dw, dh);
  }
  function playFace(steps: [number, number][], ms: number) {
    const cv = app.querySelector('.dad canvas.face') as HTMLCanvasElement | null; if (!cv) return;
    const im = faceImg(cv.dataset.src!), run = ++faceAnim;
    let i = 0;
    const step = () => {
      if (run !== faceAnim || !cv.isConnected) return;
      if (!im.naturalWidth) { im.onload = step; return; }
      drawFace(cv, im, ...steps[i]);
      if (++i < steps.length) setTimeout(step, ms);
    };
    step();
  }
  /** draw the head for the current state, right after the screen is drawn */
  function paintFace() {
    if (!app.querySelector('.dad canvas.face')) return;
    if (faceCls === '') playFace(IN_STEPS, 85);
    else playFace([[faceCls === 'gone' ? REST : 1, FACE_W]], 0);
  }
  function setFace(c: string, live = c) {
    faceCls = c;
    const f = app.querySelector('.dad .face'); if (!f) return;
    f.classList.remove('talk', 'away', 'gone'); if (live) f.classList.add(live);
    if (live === 'away' && f.tagName === 'CANVAS') playFace(OUT_STEPS, 90);
  }
  function say(rx: Reaction, delay: number) {
    const len = xVoice(rx.voice, delay) || 1.8 + rx.text.length * 0.045; // no clip: still mime the line
    faceTimers.forEach(clearTimeout); setFace('');
    faceTimers = [
      setTimeout(() => setFace('talk'), Math.max(delay, 0.7) * 1000),
      setTimeout(() => setFace('gone', 'away'), (delay + len) * 1000 + 250),
    ];
  }
  /** Dad's reaction for this player right now, or null */
  function reaction(): Reaction | null {
    if (s && s.dad === false) return null; // the host switched Dad off
    const p = me(); if (!s || !p) return null;
    const r = s.cur, ph = s.phase.k;
    if (ph === 'intro') return lineFor('hello', rid + s.rnd, hasAudio);
    if (ph === 'over') { const pl = places(s)[rid]; return lineFor(pl === 1 ? 'winner' : 'rest', rid + 'over' + s.rnd, hasAudio); }
    if ((ph === 'reveal' || ph === 'move') && r) return lineFor(revealMood(s, p, !!bad[r.n - 1]), rid + r.n + s.rnd, hasAudio);
    return null;
  }
  function sounds() {
    const p = me(); if (!s || !p) return;
    if (!loud()) xJingle(p.color);
    const r = s.cur, ph = s.phase.k, key = ph + (r ? r.n : '');
    if (key !== heard) {
      heard = key;
      switch (ph) {
        case 'intro': { if (!loud()) xSfx('start'); const rx = reaction(); if (rx) say(rx, 1.2); break; }
        case 'title': if (!loud()) xSfx('round'); break;
        case 'reveal': {
          if (!r) break;
          const v = verdict(s, p); bad[r.n] = v !== 'good';
          xSfx(v === 'joke' ? 'silly' : v === 'good' ? 'right' : 'wrong');
          const rx = reaction(); if (rx) say(rx, v === 'joke' ? 2.4 : 0.7);
          break;
        }
        case 'over': { if (places(s)[rid] === 1 && !loud()) xSfx('win'); const rx = reaction(); if (rx) say(rx, 1.5); break; }
      }
    }
    if (ph === 'ask' && !loud() && r && !(rid in r.answers) && sent === undefined && r.ends[rid]) {
      const left = Math.ceil((r.ends[rid] - hostNow()) / 1000);
      if (left <= 5 && left > 0 && left !== tickHeard) { tickHeard = left; xSfx(left === 1 ? 'lastTick' : 'tick'); }
    }
  }
  /** Dad's face and speech bubble */
  function dadCard(): string {
    const rx = reaction(); if (!rx) return '';
    const cls = 'face' + (faceCls ? ' ' + faceCls : '');
    const face = rx.face ? `<canvas class="${cls}" data-src="${rx.face}" width="${FACE_W * FACE_PX}" height="${FACE_H * FACE_PX}"></canvas>` : `<span class="${cls}">${rx.emoji}</span>`;
    return `<div class="dad ${rx.mood}">${face}<div class="bubble">${esc(rx.text)}</div></div>`;
  }

  // ---------- no TV: the race course and the round, at the top of this phone ----------
  const show = new QuizRenderer(document.createElement('canvas'), () => ({ s: s!, code: '', joinUrl: '', netError: '', offset }));
  const asking = () => !!app.querySelector('[data-a=ans],[data-a=digit],[data-a=orderpick],[data-a=ordersend]');
  const board = oldBoard<State>(app, {
    tv: show, onto: g => { show.ctx = g; }, rid, now: hostNow, loud: !!host, busy: asking, hush: () => { xMusic('off'); heard = ''; },
    crop: (_st, me) => (me.busy || switchOpen || endAsk || (fr && fr.view) ? null : [0, 0, 1920, 1080]),
  });
  /** the hosting phone plays what a TV would, so its own tunes and effects stay out of the way */
  const loud = () => board.on && board.speaker;

  // an answer the host didn't hear is sent again
  const sure = new Sure<ToHost>(send, () => joined && !!client?.connected, () => send({ t: 'hello', rid, name }));
  function join() {
    if (!url) { error = 'This game has no server address yet. Ask whoever set it up to check SETUP.md.'; render(true); return; }
    joinedAs(name, host ? '' : code); keepAwake();
    client?.close();
    const c = new RelayClient(url); client = c;
    c.onEvent = e => {
      switch (e.k) {
        case 'welcome': xSfx('join'); joined = true; error = ''; status.hidden = true; send({ t: 'hello', rid, name }); break;
        case 'host': send({ t: 'hello', rid, name }); status.hidden = true; break;
        case 'gone': if (e.id === c.host) { status.textContent = tv ? 'Waiting for the TV…' : "Waiting for the host's phone…"; status.hidden = false; } break;
        case 'down': status.textContent = linkWords(e.why, tv); status.hidden = false; break;
        case 'error': error = codeWords(e.msg); if (/No room|closed|not valid|full|left the game|Removed/.test(e.msg)) { joined = false; s = null; door = null; c.close(); if (!host && /No room|not valid/.test(e.msg)) { gameGone(code); code = ''; } } render(true); break;
        case 'msg': {
          const m = e.d as ToPhone; if (!m) break;
          if (!host && follow(m, 'phone', name)) { c.close(); client = null; return; } // the host moved everyone to another game
          if (m.t === 'fammsg') { famMsg = String(m.m || ''); render(true); break; }
          if (m.t === 'bye') { bye = true; joined = false; s = null; c.close(); client = null; render(true); break; }
          if (m.t === 'wait') { door = m.seats || []; s = null; render(true); break; }
          if (m.t === 'full') { error = `This race is full (${MAX_PLAYERS} players). You can join the next one.`; joined = false; s = null; c.close(); render(true); break; }
          if (m.t === 'state' && m.s && door && !m.s.players[rid]) break; // still at the door
          if (m.t === 'state' && m.s) {
            // the TV is running the board game: hand over to its phone screens
            if (!(m.s as any).quiz) {
              // a code from another game: go to that game's page and join there
              const g = (m.s as any).game, dir = dirOf(g);
              const rq = new URLSearchParams(location.search).get('relay');
              if (dir) { location.replace(siteRoot() + dir + '?join=' + code + (rq ? '&relay=' + encodeURIComponent(rq) : '')); return; }
              const u = new URL(location.href); u.searchParams.set('game', 'board'); u.searchParams.set('join', code); location.replace(u.toString()); return;
            }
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
  document.addEventListener('gesturestart', e => e.preventDefault());
  let lastTouch = 0;
  document.addEventListener('touchend', e => { const n = Date.now(); if (n - lastTouch < 350 && !(e.target as HTMLElement).closest('input')) e.preventDefault(); lastTouch = n; }, { passive: false });

  // ---------- screens ----------
  const pressing = holdTaps(app, () => render());
  function render(force = false) {
    const ni = document.getElementById('name') as HTMLInputElement | null; if (ni) name = ni.value.slice(0, 16);
    if (fr) fr.syncName(name);
    if (fr) fr.setStatus(!joined || !s ? 'menu' : s.phase.k === 'lobby' ? 'lobby' : 'match', !!s && s.phase.k === 'lobby');
    board.show(joined && s ? s as any : null, !tv && joined);
    sounds();
    const html = fr && fr.view ? { key: 'fr', body: fr.screen() } : screen();
    // the host phone can end a race part way, after an "are you sure?"
    const midRace = !!host && joined && !!s && s.phase.k !== 'lobby' && s.phase.k !== 'over';
    if (midRace && !(fr && fr.view)) html.body += endAsk ? `<div class="card endask"><label class="fld">End this race? Everyone goes back to the setup screen and the scores are lost.</label><div class="row2"><button class="big alt toggle" data-a="h-endyes">Yes, end it</button><button class="big" data-a="h-endno">Keep playing</button></div></div>` : `<p class="foot"><button data-a="h-end">End race</button></p>`;
    // the host phone can move everyone to another game
    if (host && joined && s && !(fr && fr.view)) html.body += switchOpen ? switchCardPhone('') : '<p class="foot"><button class="linkbtn" data-a="h-switch">Switch game</button></p>';
    if (joined && s && !(fr && fr.view)) html.body += speakerFoot(board);
    const key = html.key + (board.on ? 'b' + board.speaker : '') + (fr ? fr.key() : '') + (midRace ? 'm' + endAsk : '') + 's' + switchOpen;
    if (!force && key === lastKey) { tick(); return; }
    if (!force && pressing()) { tick(); return; }
    if (!force && document.activeElement && document.activeElement.tagName === 'INPUT' && app.contains(document.activeElement)) { tick(); return; }
    lastKey = key;
    app.innerHTML = (fr ? fr.popupHtml() + (fr.view ? '' : fr.notesHtml()) : '') + html.body;
    board.acting(app, OLD_ACTS); paintFace();
    tick();
  }

  function screen(): { key: string; body: string } {
    if (joined && !s && door) return { key: 'door' + JSON.stringify(door), body: doorHtml(door) };
    if (bye) return { key: 'bye', body: `<div class="watch"><div class="tv">📺</div><p>The host has gone back to the main menu.</p></div><a class="big" href="${esc(menuHref())}">Main menu<small>Pick the next game, then join with its code</small></a>` };
    if (!joined || !s) {
      const needCode = !host && (!codeFromUrl || !!error);
      return {
        key: 'join' + error + joined + (needCode ? code : ''),
        body: `<div class="title"><h1>Xmas Quiz</h1><p>${host ? 'Host a race on this phone' : 'Race the reindeer to the North Pole'}</p></div>
        <div class="card">
          ${needCode ? `<label class="fld">Room code: tap the letters on the TV or the host's phone</label>
            <div class="codebox" id="codebox">${Array.from({ length: CODE_LEN }, (_, i) => `<i class="${i === code.length ? 'cur' : ''}">${code[i] || ''}</i>`).join('')}</div>
            <input id="code" class="hidden-inp" maxlength="${CODE_LEN}" autocomplete="off" autocapitalize="characters" value="${code}" aria-label="Room code">
            <div class="letters">${CODE_ALPHABET.split('').map(ch => `<button class="lt" data-a="letter" data-l="${ch}">${ch}</button>`).join('')}<button class="lt del" data-a="del">⌫</button></div>` : ''}
          <label class="fld" for="name" style="margin-top:12px">Your name</label>
          <input id="name" class="inp" maxlength="16" autocomplete="off" value="${esc(name)}" placeholder="e.g. Grandma">
        </div>
        ${error ? `<p class="err">${esc(error)}</p>` : ''}
        ${host && host.netError && !host.code ? `<p class="err">${esc(host.netError)}</p>` : ''}
        <button class="big" data-a="join" ${(client && !error) || wantJoin ? 'disabled' : ''}>${(client && !error) || wantJoin ? (host ? 'Opening the race…' : 'Joining…') : host ? 'Create the race' : 'Join the race'}</button>
        ${host ? '<p class="foot keep">This phone runs the game, so keep it on and on this page. A TV is optional.</p>' : ''}
        ${fr ? '<button class="big alt toggle" data-a="friends">Friends</button>' : ''}
        <p class="foot keep">Keep this page open. Your phone is your controller.${host ? '' : ' The race is on the TV, or on here if there is no TV.'}</p>`,
      };
    }
    const p = me();
    if (!p) return { key: 'wait', body: `<div class="watch"><div class="tv">📺</div><p>Saying hello…</p></div>` };
    const ph = s.phase, r = s.cur;
    const bar = `<div class="bar" style="--team:${RACERS[p.color].color};color:${dark(p.color) ? '#1a1300' : '#fff'}"><b>${esc(p.name)}</b><span class="me">${ph.k === 'lobby' ? '' : `${p.score} steps · ${ordinal(places(s)[rid])}`}</span><button class="mute ${AudioSettings.musicOff || AudioSettings.muted ? 'off' : ''}" data-a="music" aria-label="${AudioSettings.musicOff ? 'Music off' : 'Music on'}">🎵</button><button class="mute" data-a="mute" aria-label="${AudioSettings.muted ? 'Sound off' : 'Sound on'}">${AudioSettings.muted ? '🔇' : '🔊'}</button></div>`;
    switch (ph.k) {
      case 'lobby': return lobby(p, bar);
      case 'intro': return { key: 'intro', body: bar + `<div class="prompt huge">Get ready!</div><p class="sub lg">Answer on this phone. ${s.speed ? 'Speed points are on: be quick for a bonus!' : 'Fast or slow, the points are the same.'}</p>${dadCard()}` };
      case 'title': {
        const info = roundInfo(r!);
        return { key: 'title' + r!.n, body: bar + `<p class="sub lg">Round ${r!.n + 1} of ${s.rounds}</p><div class="prompt huge">${info.title}</div><p class="sub lg">${esc(info.how)}</p>${r!.double ? '<div class="double">Double points!</div>' : ''}${r!.n > 0 ? raceStrip() : ''}` };
      }
      case 'ask': return ask(p, bar);
      case 'reveal': return reveal(p, bar);
      case 'move': {
        const pl = places(s)[rid], n = racers(s).length;
        return { key: 'move' + r!.n + pl + s.v, body: bar + `<div class="prompt huge">${ordinal(pl)}</div><p class="sub lg">of ${n} · ${p.score} steps</p>${raceStrip()}` };
      }
      case 'over': {
        const pl = places(s)[rid];
        return { key: 'over' + pl, body: bar + `<div class="prompt huge">${pl === 1 ? '🏆 You won!' : 'You came ' + ordinal(pl)}</div><p class="sub lg">${p.score} steps</p>${dadCard()}${raceStrip()}
          ${host ? '<button class="big" data-a="again">Back to setup<small>Same players, pick the next race</small></button><button class="big alt toggle" data-a="h-menu">Main menu</button>' : '<p class="hint center">The host picks what happens next.</p>'}${foot()}` };
      }
    }
  }

  // the race so far, for phones without a TV: one lane each, the sleigh as far along as its steps
  function raceStrip() {
    const st = s!, len = courseLength(st), pl = places(st);
    const moving = st.phase.k === 'move' || st.phase.k === 'over';
    const rows = racers(st).filter(x => x.online || x.bot || x.score > 0).sort((a, b) => b.score - a.score);
    if (board.on) return ''; // the course itself is at the top of the phone
    return `<div class="strip">${rows.map(x => {
      const sc = moving ? x.score : x.prev, pct = Math.min(100, (sc / len) * 100);
      return `<div class="lane ${x.rid === rid ? 'me' : ''}"><span class="ln">${ordinal(pl[x.rid])} ${esc(x.name)}</span><span class="track"><i style="left:${pct.toFixed(1)}%;--c:${RACERS[x.color].color}">🛷</i></span><b>${sc}</b></div>`;
    }).join('')}<div class="pole">🎄 North Pole</div></div>`;
  }

  // the host's own controls, shown in the lobby of the phone that runs the game
  // the host phone's join card: QR code and room code
  function hostPanel() {
    const link = roomLink(code);
    let qr = '';
    try { const q = qrcode(0, 'M'); q.addData(link); q.make(); qr = q.createDataURL(6, 2); } catch { /* */ }
    return `<div class="card hostcard"><label class="fld">You're hosting. Others scan this or type the code.</label>
      <div class="hostjoin">${qr ? `<img src="${qr}" alt="QR code to join">` : ''}<div class="hcode">${esc(code)}</div></div>
      <p class="hint">This phone runs the game: keep it on and on this page. A TV is optional: open the game on it and choose "Show it here".</p></div>`;
  }
  // every game choice behind one Options button: on the host phone, or on the first phone in when a TV hosts
  function optionsCard() {
    const st = s!, bots = racers(st).filter(x => x.bot), n = racers(st).length;
    const sum = `${LENGTHS.find(l => l.n === st.rounds)?.name || ''} · ${st.rounds} rounds · ${packName(st.pack)} pack · ${LEVELS[st.level || 0]}${st.ramp === false ? '' : ', harder as it goes'} · speed ${st.speed ? 'on' : 'off'} · Dad ${st.dad !== false ? 'on' : 'off'} · ${bots.length} computer${bots.length === 1 ? '' : 's'}`;
    const head = host ? '' : '<label class="fld">You were first in, so you pick the options</label>';
    if (!optsOpen) return `<div class="card">${head}<button class="big alt toggle" data-a="h-opts">⚙ Options<small>${esc(sum)}</small></button></div>`;
    return `<div class="card hostcard">${head}<label class="fld">How long?</label>
      <div class="seg">${LENGTHS.map(l => `<button class="${st.rounds === l.n ? 'on' : ''}" data-a="h-len" data-n="${l.n}">${l.name}<small>${l.n} rounds</small></button>`).join('')}</div>
      <label class="fld">Question pack</label>
      <div class="seg">${PACKS.map(x => `<button class="${packOf(st.pack) === x.v ? 'on' : ''}" data-a="h-pack" data-v="${x.v}">${x.name}</button>`).join('')}</div>
      <label class="fld">Questions</label>
      <div class="seg">${LEVELS.map((l, i) => `<button class="${(st.level || 0) === i ? 'on' : ''}" data-a="h-level" data-n="${i}">${l}</button>`).join('')}</div>
      <div class="seg"><span class="cnt ${st.ramp === false ? '' : 'on'}">${st.ramp === false ? 'Same all race' : 'Harder as it goes ✓'}</span><button data-a="h-ramp">${st.ramp === false ? 'Turn on' : 'Turn off'}</button></div>
      <label class="fld">Computer players</label>
      <p class="hint">Tap a level to add a computer:</p>
      <div class="seg addbots">${BOT_SKILL.map((k, i) => `<button data-a="h-bot" data-n="${i}" ${n < MAX_PLAYERS ? '' : 'disabled'}>${k.name}</button>`).join('')}</div>
      ${bots.length ? `<div class="seg"><button data-a="h-nobot">− Remove the last one</button><span class="cnt">${bots.length}</span></div>
        <p class="hint">Tap a computer to change its level.</p><div class="bots">${bots.map(x => `<button class="botk" data-a="h-skill" data-r="${esc(x.rid)}" style="--c:${RACERS[x.color].color}"><b>${esc(x.name)}</b><span>${BOT_SKILL[x.skill || 0].name}</span></button>`).join('')}</div>` : ''}
      ${host && racers(st).some(x => !x.bot && x.rid !== rid) ? `<label class="fld">Remove a player</label><div class="seg wrap kick">${kickHtml(racers(st).filter(x => !x.bot && x.rid !== rid), kickAsk, '', 'h-')}</div>` : ''}
      <label class="fld">Speed points (fastest right +2, next +1)</label>
      <div class="seg"><span class="cnt ${st.speed ? 'on' : ''}">${st.speed ? 'On ⚡' : 'Off'}</span><button data-a="h-speed">${st.speed ? 'Turn off' : 'Turn on'}</button></div>
      <label class="fld">Dad: floating head and commentary on the phones</label>
      <div class="seg"><span class="cnt ${st.dad !== false ? 'on' : ''}">${st.dad !== false ? 'On 👨' : 'Off'}</span><button data-a="h-dad">${st.dad !== false ? 'Turn off' : 'Turn on'}</button></div>
      <button class="big" data-a="h-opts">Done</button></div>`;
  }
  /** a setup change: straight to the game on the host phone, or sent to the TV from the first phone in */
  function ctl(a: string, n?: number, r?: string, pw?: string) {
    if (host) {
      if (a === 'skill') host.skill(r || '');
      else host.act(a as any, n);
      return;
    }
    send({ t: 'opt', a, n, r, pw } as any);
  }

  function lobby(p: Racer, bar: string) {
    const st = s!;
    const others = racers(st).filter(x => x.rid !== rid);
    const body = `${bar}
      ${host ? hostPanel() : ''}
      ${host ? '<button class="big" data-a="start">Start the race<small>Everyone in? Off we go!</small></button>' + optionsCard() : '<p class="hint center">Waiting for the host to start the race…</p>'}
      <div class="card"><label class="fld">How long do you want to answer each question?</label>
        <div class="paces">${PACES.map((x, i) => `<button class="pace ${p.pace === i ? 'on' : ''}" data-a="pace" data-n="${i}"><b>${x.name}</b><span>${x.s} seconds</span></button>`).join('')}</div>
        <p class="hint">${s!.speed ? 'Speed points are on: the fastest right answers get +2 and +1.' : 'No points for speed, so pick whatever feels comfy.'}</p></div>
      <button class="big alt toggle" data-a="color"><span class="swatch" style="background:${RACERS[p.color].color}"></span>${words('Change my colour', st.pack)}</button>
      <div class="card"><label class="fld">In the race (${racers(st).length} of ${MAX_PLAYERS})</label><div class="who">${[p, ...others].map(x => `<span style="--c:${RACERS[x.color].color}">${esc(x.name)}</span>`).join('')}</div></div>
      <button class="big alt toggle" data-a="share">Share the room link</button>
      ${host ? '<button class="big alt toggle" data-a="h-menu">Main menu<small>Pick a different game</small></button>' : ''}
      ${foot()}`;
    return { key: 'lobby' + st.v + famMsg + code + optsOpen, body };
  }

  function ask(p: Racer, bar: string): { key: string; body: string } {
    const r = s!.cur!;
    if (draftRound !== r.n) { draftRound = r.n; digits = ''; orderPick = []; sent = undefined; }
    const mine = rid in r.answers ? r.answers[rid] : sent;
    const end = r.ends[rid];
    const timer = end ? `<p class="timer" data-until="${end}" data-fmt="{s} seconds left"></p>` : '';
    if (!end) return { key: 'late' + r.n, body: bar + watch('Next question coming up!') };
    if (mine !== undefined) return { key: 'locked' + r.n, body: bar + `<div class="locked">✓ Locked in</div><p class="sub lg">${esc(answerText(r, mine))}</p>${watch('Watch the TV')}` };
    if (hostNow() > end) return { key: 'timeup' + r.n, body: bar + `<div class="prompt huge">Time's up</div>${watch()}` };
    switch (r.kind) {
      case 'quiz': case 'crowd': {
        const q = r.kind === 'quiz' ? r.item : r.item;
        return { key: 'q' + r.n, body: bar + `<div class="q">${esc(q.q)}</div>
          <div class="opts">${q.a.map((a, i) => `<button class="opt" data-a="ans" data-n="${i}"><i>${LETTERS[i]}</i>${esc(a)}</button>`).join('')}</div>${timer}` };
      }
      case 'guess': {
        const q = r.item;
        return { key: 'g' + r.n + digits, body: bar + `<div class="q">${esc(q.q)}</div>
          <div class="numbox">${digits ? (q.unit ? Number(digits).toLocaleString('en-GB') : digits) : '<span>type a number</span>'}${q.unit && digits ? `<small>${esc(q.unit)}</small>` : ''}</div>
          <div class="keypad">${[1, 2, 3, 4, 5, 6, 7, 8, 9].map(d => `<button data-a="digit" data-n="${d}">${d}</button>`).join('')}<button data-a="undigit" class="k-del">⌫</button><button data-a="digit" data-n="0">0</button><button data-a="sendguess" class="k-ok" ${digits ? '' : 'disabled'}>Send</button></div>${timer}` };
      }
      case 'order': {
        const q = r.item;
        return { key: 'o' + r.n + orderPick.join(), body: bar + `<div class="q">${esc(q.q)}</div><p class="sub lg">Tap <b>${esc(q.first.toLowerCase())}</b> first, <b>${esc(q.last.toLowerCase())}</b> last</p>
          <div class="opts">${r.shown.map(it => { const k = orderPick.indexOf(it); return `<button class="opt ${k >= 0 ? 'picked' : ''}" data-a="orderpick" data-n="${it}" ${k >= 0 ? 'disabled' : ''}><i>${k >= 0 ? k + 1 : ''}</i>${esc(q.items[it])}</button>`; }).join('')}</div>
          ${orderPick.length ? `<div class="row2"><button class="big alt toggle" data-a="orderreset">Start again</button>${orderPick.length === 4 ? '<button class="big" data-a="ordersend">Lock it in</button>' : ''}</div>` : ''}${timer}` };
      }
      case 'lucky':
        return { key: 'l' + r.n, body: bar + `<div class="q">Pick a present!</div><div class="presents">${[0, 1, 2, 3, 4, 5].map(i => `<button data-a="ans" data-n="${i}" style="--c:${RACERS[i].color}">🎁</button>`).join('')}</div>${timer}` };
    }
  }

  function answerText(r: NonNullable<State['cur']>, v: any): string {
    switch (r.kind) {
      case 'quiz': return 'You said: ' + r.item.a[v];
      case 'crowd': return 'You picked: ' + r.item.a[v];
      case 'guess': return 'Your guess: ' + Number(v).toLocaleString('en-GB');
      case 'order': return (v as number[]).map((i, k) => `${k + 1}. ${r.item.items[i]}`).join('  ');
      case 'lucky': return 'Present ' + (v + 1);
    }
  }

  function reveal(p: Racer, bar: string) {
    const r = s!.cur!, gain = r.gains[rid] ?? 0, had = rid in r.answers, v = r.answers[rid];
    let head = '', sub = '';
    switch (r.kind) {
      case 'quiz': head = !had ? '⏰ No answer' : v === r.item.ok ? '✅ Right!' : '❌ Not this time'; sub = 'The answer: ' + correctAnswerText(r); break;
      case 'crowd': head = !had ? '⏰ No answer' : gain >= 3 ? '🙌 With the crowd!' : '🤔 Out on your own'; sub = 'Most picked: ' + r.item.a[r.counts.indexOf(Math.max(...r.counts))]; break;
      case 'guess': head = !had ? '⏰ No guess' : r.exact.includes(rid) ? '🎯 Spot on!' : `You guessed ${Number(v).toLocaleString('en-GB')}`; sub = 'The answer: ' + correctAnswerText(r); break;
      case 'order': head = !had ? '⏰ No answer' : `${(v as number[]).filter((x, i) => x === i).length} of 4 in the right place`; sub = r.item.items.map((t, i) => `${i + 1}. ${t}`).join('  '); break;
      case 'lucky': head = !had ? '⏰ No present' : `Your present had +${r.lucky[v]}`; break;
    }
    const tail = (r.tail.includes(rid) && gain > 0 ? '<p class="sub">Includes a +1 tailwind for catching up</p>' : '')
      + (r.fast && r.fast.includes(rid) ? `<p class="sub">⚡ ${r.fast[0] === rid ? 'Fastest' : 'Second fastest'}: +${r.fast[0] === rid ? 2 : 1} speed points</p>` : '');
    if (r.kind === 'quiz' && had && r.joke !== undefined && v === r.joke) head = '🤦 Really?';
    return { key: 'rev' + r.n, body: bar + `<div class="prompt huge">${head}</div>${dadCard()}${sub ? `<p class="sub lg">${esc(sub)}</p>` : ''}<div class="gain">+${gain}<small>steps</small></div>${tail}${r.double ? '<p class="sub">Double points!</p>' : ''}` };
  }

  function watch(t = 'Watch the TV') { return board.on ? `<p class="sub lg">${t === 'Watch the TV' ? 'Waiting for the others…' : esc(t)}</p>` : `<div class="watch"><div class="tv">📺</div><p>${esc(t)}</p></div>`; }
  function foot() {
    return `<p class="foot">${fr ? '<button data-a="friends">Friends</button> · ' : ''}${s && s.phase.k === 'lobby' ? '<button data-a="rename">Change name</button> · ' : ''}Room ${esc(code)}</p>`;
  }

  function keepName() { const ni = document.getElementById('name') as HTMLInputElement | null; if (ni) name = cleanName(ni.value); }
  function shareRoom() {
    const link = roomLink(code), text = `Join our race in Xmas Quiz: room ${code}`;
    if ((navigator as any).share) { (navigator as any).share({ title: 'Xmas Quiz', text, url: link }).catch(() => {}); return; }
    navigator.clipboard?.writeText(link).then(() => { const b = app.querySelector('[data-a=share]'); if (b) b.textContent = 'Link copied!'; }).catch(() => {});
  }
  app.addEventListener('click', e => { if ((e.target as HTMLElement).closest('#codebox')) (document.getElementById('code') as HTMLInputElement | null)?.focus(); });
  app.addEventListener('input', e => {
    const el = e.target as HTMLInputElement;
    if (el.id === 'code') { keepName(); code = cleanCode(el.value); render(true); (document.getElementById('code') as HTMLInputElement | null)?.focus(); }
  });

  function tick() {
    for (const el of app.querySelectorAll<HTMLElement>('[data-until]')) {
      const left = Math.max(0, Math.ceil((+el.dataset.until! - hostNow()) / 1000));
      el.textContent = el.dataset.fmt!.replace('{s}', String(left));
      el.classList.toggle('low', left <= 5);
    }
  }
  setInterval(() => render(), 250);

  function submit(v: any) { const r = s?.cur; if (!r) return; sent = v; xSfx('tap'); sure.do({ t: 'ans', r: r.n, v }, () => s?.phase.k === 'ask' && s.cur?.n === r.n && !(rid in s.cur.answers)); render(true); }

  // ---------- input ----------
  app.addEventListener('click', e => {
    const b = (e.target as HTMLElement).closest('button') as HTMLButtonElement | null;
    if (!b || b.disabled) return;
    keepAwake(); soundOn();
    if (b.dataset.a === 'music') { AudioSettings.musicOff = !AudioSettings.musicOff; saveAudio(); xVolumes(); render(true); return; }
    if (b.dataset.a === 'mute') { AudioSettings.muted = !AudioSettings.muted; saveAudio(); xVolumes(); render(true); return; }
    if (b.dataset.a === 'speaker') { board.setSpeaker(!board.speaker); render(true); return; }
    if (fr && b.dataset.a && fr.click(b.dataset.a, b)) return;
    const n = +(b.dataset.n || 0);
    switch (b.dataset.a) {
      case 'h-end': endAsk = true; render(true); return;
      case 'h-switch': switchOpen = !switchOpen; render(true); return;
      case 'switchno': switchOpen = false; render(true); return;
      case 'switch': rememberName(name); host?.switchTo(b.dataset.v || ''); return;
      case 'h-endno': endAsk = false; render(true); return;
      case 'h-endyes': endAsk = false; host?.act('end'); return;
      case 'h-opts': optsOpen = !optsOpen; render(true); return;
      case 'h-len': ctl('len', n); return;
      case 'h-level': ctl('level', n); return;
      case 'h-ramp': ctl('ramp'); return;
      case 'h-bot': ctl('bot', n); return;
      case 'h-nobot': ctl('nobot'); return;
      case 'h-speed': ctl('speed'); return;
      case 'h-dad': ctl('dad'); return;
      case 'h-pack': host?.pack(packOf(b.dataset.v)); return;
      case 'h-menu': host?.act('menu'); return;
      case 'h-skill': ctl('skill', undefined, b.dataset.r || ''); return;
      case 'h-kick': kickAsk = b.dataset.r || ''; render(true); return;
      case 'h-kickno': kickAsk = ''; render(true); return;
      case 'h-kickyes': kickAsk = ''; host?.kick(b.dataset.r || ''); render(true); return;
      case 'join': {
        if (host) {
          name = cleanName((document.getElementById('name') as HTMLInputElement).value) || name;
          if (!name) { error = 'Type your name first'; render(true); return; }
          localStorage.setItem(NAME, name); error = '';
          if (host.code) { code = host.code; join(); } else { wantJoin = true; render(true); }
          return;
        }
        const ci = document.getElementById('code') as HTMLInputElement | null;
        if (ci) code = cleanCode(ci.value);
        name = cleanName((document.getElementById('name') as HTMLInputElement).value) || name;
        if (code.length !== CODE_LEN) { error = 'The room code has ' + CODE_LEN + ' letters'; render(true); return; }
        if (!name) { error = 'Type your name first'; render(true); return; }
        localStorage.setItem(NAME, name); error = ''; join(); return;
      }
      case 'take': send({ t: 'take', rid: b.dataset.r || '' }); return;
      case 'letter': keepName(); if (code.length < CODE_LEN) code += b.dataset.l; error = ''; render(true); return;
      case 'del': keepName(); code = code.slice(0, -1); render(true); return;
      case 'share': shareRoom(); return;
      case 'pace': send({ t: 'pace', p: n }); break;
      case 'color': send({ t: 'color' }); break;
      // only the host starts the game or goes back to setup (or the TV)
      case 'start': host?.act('start'); return;
      case 'again': host?.act('again'); return;
      case 'rename': joined = false; client?.close(); client = null; s = null; codeFromUrl = code; render(true); return;
      case 'ans': submit(n); return;
      case 'digit': if (digits.length < 8) digits = (digits + n).replace(/^0+(?=\d)/, ''); render(true); return;
      case 'undigit': digits = digits.slice(0, -1); render(true); return;
      case 'sendguess': if (digits) submit(Number(digits)); return;
      case 'orderpick': if (!orderPick.includes(n) && orderPick.length < 4) orderPick.push(n); render(true); return;
      case 'orderreset': orderPick = []; render(true); return;
      case 'ordersend': if (orderPick.length === 4) submit(orderPick.slice()); return;
      default: return;
    }
    b.disabled = true;
  });
  app.addEventListener('keydown', e => { if (e.key === 'Enter' && (e.target as HTMLElement).tagName === 'INPUT') (app.querySelector('[data-a=join]') as HTMLButtonElement)?.click(); });

  if (host) { if (name && host.resumed) wantJoin = true; render(true); } // only a reloaded race rejoins by itself; a new one waits for the name
  else if (code.length === CODE_LEN && name) join(); else render(true);
}

function roomLink(code: string) {
  const u = new URL(location.href); u.search = ''; u.hash = '';
  u.searchParams.set('join', code);
  const r = new URLSearchParams(location.search).get('relay'); if (r) u.searchParams.set('relay', r);
  return u.toString();
}
function dark(c: number) { return RACERS[c].name === 'Yellow' || RACERS[c].name === 'Teal'; }
function ordinal(n: number) { return n + (n % 10 === 1 && n % 100 !== 11 ? 'st' : n % 10 === 2 && n % 100 !== 12 ? 'nd' : n % 10 === 3 && n % 100 !== 13 ? 'rd' : 'th'); }
function esc(s: string) { return s.replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]!)); }
