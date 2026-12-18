// Quiz Race on the phone: one big question at a time, big buttons, no swiping, no rush.
// Joining, reconnecting, friends and invites work exactly as in the board game's phone (src/play/main.ts).

import { RelayClient, relayUrl, newRid, cleanCode, cleanName, CODE_LEN, CODE_ALPHABET } from '../net/relay';
import type { ToHost, ToPhone } from './proto';
import { State, Racer, PACES, KIND_INFO, racers, places, correctAnswerText, MAX_PLAYERS } from './engine';
import { QUIZ, GUESS, ORDER, CROWD, RACERS } from './content';
import { PhoneFriends } from '../play/friends-ui';

const RID = 'longrace.rid', NAME = 'longrace.name';
const LETTERS = 'ABCD';

export function startQuizPhone(codeFromUrl: string) {
  document.body.className = 'phone quizphone';
  const app = document.createElement('div'); app.id = 'app'; document.body.appendChild(app);
  const status = document.createElement('div'); status.className = 'status'; status.hidden = true; document.body.appendChild(status);

  const rid = localStorage.getItem(RID) || newRid(); localStorage.setItem(RID, rid);
  let name = localStorage.getItem(NAME) || localStorage.getItem('brinkline.name') || '';
  let code = cleanCode(codeFromUrl);
  let s: State | null = null, offset = 0;
  let client: RelayClient | null = null;
  let error = '';
  let joined = false;
  let lastKey = '';
  // what this phone is putting together before it sends it
  let draftRound = -1, digits = '', orderPick: number[] = [], sent: any = undefined;
  const url = relayUrl(location.search);
  const fr: PhoneFriends | null = url ? new PhoneFriends(url, {
    name: () => name,
    room: () => (joined && client ? code : ''),
    inLobby: () => joined && !!s && s.phase.k === 'lobby',
    join: room => { code = cleanCode(room); if (!name) name = 'Player'; localStorage.setItem(NAME, name); joined = false; s = null; error = ''; join(); },
    redraw: () => render(),
  }) : null;

  const hostNow = () => Date.now() + offset;
  const me = (): Racer | undefined => (s ? s.players[rid] : undefined);
  const send = (m: ToHost) => client?.send(m);

  function join() {
    if (!url) { error = 'This game has no server address yet. Ask whoever set it up to check SETUP.md.'; render(true); return; }
    client?.close();
    const c = new RelayClient(url); client = c;
    c.onEvent = e => {
      switch (e.k) {
        case 'welcome': joined = true; error = ''; status.hidden = true; send({ t: 'hello', rid, name }); break;
        case 'host': send({ t: 'hello', rid, name }); status.hidden = true; break;
        case 'gone': if (e.id === c.host) { status.textContent = 'Waiting for the TV…'; status.hidden = false; } break;
        case 'down': status.textContent = 'Reconnecting…'; status.hidden = false; break;
        case 'error': error = e.msg; if (/No room|closed|not valid|full|left the game/.test(e.msg)) { joined = false; s = null; c.close(); } render(true); break;
        case 'msg': {
          const m = e.d as ToPhone; if (!m) break;
          if (m.t === 'full') { error = `This race is full (${MAX_PLAYERS} players). You can join the next one.`; joined = false; s = null; c.close(); render(true); break; }
          if (m.t === 'state' && m.s) {
            // the TV is running the board game: hand over to its phone screens
            if (!(m.s as any).quiz) { const u = new URL(location.href); u.searchParams.set('game', 'board'); u.searchParams.set('join', code); location.replace(u.toString()); return; }
            if (!s || m.s.v >= s.v || m.s.v < s.v - 500) { s = m.s; offset = m.now - Date.now(); render(); }
          }
          break;
        }
      }
    };
    c.open({ code, name, rid });
    const rq = new URLSearchParams(location.search).get('relay');
    history.replaceState(null, '', location.pathname + '?join=' + code + (rq ? '&relay=' + rq : ''));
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
  function render(force = false) {
    const ni = document.getElementById('name') as HTMLInputElement | null; if (ni) name = ni.value.slice(0, 16);
    if (fr) fr.syncName(name);
    if (fr) fr.setStatus(!joined || !s ? 'menu' : s.phase.k === 'lobby' ? 'lobby' : 'match', !!s && s.phase.k === 'lobby');
    const html = fr && fr.view ? { key: 'fr', body: fr.screen() } : screen();
    const key = html.key + (fr ? fr.key() : '');
    if (!force && key === lastKey) { tick(); return; }
    if (!force && document.activeElement && document.activeElement.tagName === 'INPUT' && app.contains(document.activeElement)) { tick(); return; }
    lastKey = key;
    app.innerHTML = (fr ? fr.popupHtml() + (fr.view ? '' : fr.notesHtml()) : '') + html.body;
    tick();
  }

  function screen(): { key: string; body: string } {
    if (!joined || !s) {
      const needCode = !codeFromUrl || !!error;
      return {
        key: 'join' + error + joined + (needCode ? code : ''),
        body: `<div class="title"><h1>The Long Race</h1><p>Quiz Race to the North Pole</p></div>
        <div class="card">
          ${needCode ? `<label class="fld">Room code: tap the letters shown on the TV</label>
            <div class="codebox" id="codebox">${Array.from({ length: CODE_LEN }, (_, i) => `<i class="${i === code.length ? 'cur' : ''}">${code[i] || ''}</i>`).join('')}</div>
            <input id="code" class="hidden-inp" maxlength="${CODE_LEN}" autocomplete="off" autocapitalize="characters" value="${code}" aria-label="Room code">
            <div class="letters">${CODE_ALPHABET.split('').map(ch => `<button class="lt" data-a="letter" data-l="${ch}">${ch}</button>`).join('')}<button class="lt del" data-a="del">⌫</button></div>` : ''}
          <label class="fld" for="name" style="margin-top:12px">Your name</label>
          <input id="name" class="inp" maxlength="16" autocomplete="off" value="${esc(name)}" placeholder="e.g. Grandma">
        </div>
        ${error ? `<p class="err">${esc(error)}</p>` : ''}
        <button class="big" data-a="join" ${client && !error ? 'disabled' : ''}>${client && !error ? 'Joining…' : 'Join the race'}</button>
        ${fr ? '<button class="big alt toggle" data-a="friends">Friends</button>' : ''}
        <p class="foot">Keep this page open. Your phone is your controller; the TV shows the race.</p>`,
      };
    }
    const p = me();
    if (!p) return { key: 'wait', body: `<div class="watch"><div class="tv">📺</div><p>Saying hello to the TV…</p></div>` };
    const ph = s.phase, r = s.cur;
    const bar = `<div class="bar" style="--team:${RACERS[p.color].color};color:${dark(p.color) ? '#1a1300' : '#fff'}"><b>${esc(p.name)}</b><span class="me">${ph.k === 'lobby' ? '' : `${p.score} steps · ${ordinal(places(s)[rid])}`}</span></div>`;
    switch (ph.k) {
      case 'lobby': return lobby(p, bar);
      case 'intro': return { key: 'intro', body: bar + `<div class="prompt huge">Get ready!</div><p class="sub lg">Answer on this phone. Fast or slow, the points are the same.</p>${watch()}` };
      case 'title': {
        const info = KIND_INFO[r!.kind];
        return { key: 'title' + r!.n, body: bar + `<p class="sub lg">Round ${r!.n + 1} of ${s.rounds}</p><div class="prompt huge">${info.title}</div><p class="sub lg">${esc(info.how)}</p>${r!.double ? '<div class="double">Double points!</div>' : ''}` };
      }
      case 'ask': return ask(p, bar);
      case 'reveal': return reveal(p, bar);
      case 'move': {
        const pl = places(s)[rid], n = racers(s).length;
        return { key: 'move' + r!.n + pl, body: bar + `<div class="prompt huge">${ordinal(pl)}</div><p class="sub lg">of ${n} · ${p.score} steps</p>${watch('Watch the sleighs move!')}` };
      }
      case 'over': {
        const pl = places(s)[rid];
        return { key: 'over' + pl, body: bar + `<div class="prompt huge">${pl === 1 ? '🏆 You won!' : 'You came ' + ordinal(pl)}</div><p class="sub lg">${p.score} steps</p>
          <button class="big" data-a="again">Race again</button>${foot()}` };
      }
    }
  }

  function lobby(p: Racer, bar: string) {
    const st = s!;
    const others = racers(st).filter(x => x.rid !== rid);
    const body = `${bar}
      <div class="card"><label class="fld">How long do you want to answer each question?</label>
        <div class="paces">${PACES.map((x, i) => `<button class="pace ${p.pace === i ? 'on' : ''}" data-a="pace" data-n="${i}"><b>${x.name}</b><span>${x.s} seconds</span></button>`).join('')}</div>
        <p class="hint">No points for speed, so pick whatever feels comfy.</p></div>
      <button class="big alt toggle" data-a="color"><span class="swatch" style="background:${RACERS[p.color].color}"></span>Change my colour</button>
      <div class="card"><label class="fld">In the race (${racers(st).length} of ${MAX_PLAYERS})</label><div class="who">${[p, ...others].map(x => `<span style="--c:${RACERS[x.color].color}">${esc(x.name)}</span>`).join('')}</div></div>
      <button class="big" data-a="start">Start the race<small>Everyone in? Off we go!</small></button>
      <button class="big alt toggle" data-a="share">Share the room link</button>
      ${foot()}`;
    return { key: 'lobby' + st.v, body };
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
        const q = r.kind === 'quiz' ? QUIZ[r.idx] : CROWD[r.idx];
        return { key: 'q' + r.n, body: bar + `<div class="q">${esc(q.q)}</div>
          <div class="opts">${q.a.map((a, i) => `<button class="opt" data-a="ans" data-n="${i}"><i>${LETTERS[i]}</i>${esc(a)}</button>`).join('')}</div>${timer}` };
      }
      case 'guess': {
        const q = GUESS[r.idx];
        return { key: 'g' + r.n + digits, body: bar + `<div class="q">${esc(q.q)}</div>
          <div class="numbox">${digits ? (q.unit ? Number(digits).toLocaleString('en-GB') : digits) : '<span>type a number</span>'}${q.unit && digits ? `<small>${esc(q.unit)}</small>` : ''}</div>
          <div class="keypad">${[1, 2, 3, 4, 5, 6, 7, 8, 9].map(d => `<button data-a="digit" data-n="${d}">${d}</button>`).join('')}<button data-a="undigit" class="k-del">⌫</button><button data-a="digit" data-n="0">0</button><button data-a="sendguess" class="k-ok" ${digits ? '' : 'disabled'}>Send</button></div>${timer}` };
      }
      case 'order': {
        const q = ORDER[r.idx];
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
      case 'quiz': return 'You said: ' + QUIZ[r.idx].a[v];
      case 'crowd': return 'You picked: ' + CROWD[r.idx].a[v];
      case 'guess': return 'Your guess: ' + Number(v).toLocaleString('en-GB');
      case 'order': return (v as number[]).map((i, k) => `${k + 1}. ${ORDER[r.idx].items[i]}`).join('  ');
      case 'lucky': return 'Present ' + (v + 1);
    }
  }

  function reveal(p: Racer, bar: string) {
    const r = s!.cur!, gain = r.gains[rid] ?? 0, had = rid in r.answers, v = r.answers[rid];
    let head = '', sub = '';
    switch (r.kind) {
      case 'quiz': head = !had ? '⏰ No answer' : v === QUIZ[r.idx].ok ? '✅ Right!' : '❌ Not this time'; sub = 'The answer: ' + correctAnswerText(r); break;
      case 'crowd': head = !had ? '⏰ No answer' : gain >= 3 ? '🙌 With the crowd!' : '🤔 Out on your own'; sub = 'Most picked: ' + CROWD[r.idx].a[r.counts.indexOf(Math.max(...r.counts))]; break;
      case 'guess': head = !had ? '⏰ No guess' : r.exact.includes(rid) ? '🎯 Spot on!' : `You guessed ${Number(v).toLocaleString('en-GB')}`; sub = 'The answer: ' + correctAnswerText(r); break;
      case 'order': head = !had ? '⏰ No answer' : `${(v as number[]).filter((x, i) => x === i).length} of 4 in the right place`; sub = ORDER[r.idx].items.map((t, i) => `${i + 1}. ${t}`).join('  '); break;
      case 'lucky': head = !had ? '⏰ No present' : `Your present had +${r.lucky[v]}`; break;
    }
    const tail = r.tail.includes(rid) && gain > 0 ? '<p class="sub">Includes a +1 tailwind for catching up</p>' : '';
    return { key: 'rev' + r.n, body: bar + `<div class="prompt huge">${head}</div>${sub ? `<p class="sub lg">${esc(sub)}</p>` : ''}<div class="gain">+${gain}<small>steps</small></div>${tail}${r.double ? '<p class="sub">Double points!</p>' : ''}` };
  }

  function watch(t = 'Watch the TV') { return `<div class="watch"><div class="tv">📺</div><p>${esc(t)}</p></div>`; }
  function foot() {
    return `<p class="foot">${fr ? '<button data-a="friends">Friends</button> · ' : ''}${s && s.phase.k === 'lobby' ? '<button data-a="rename">Change name</button> · ' : ''}Room ${esc(code)}</p>`;
  }

  function keepName() { const ni = document.getElementById('name') as HTMLInputElement | null; if (ni) name = cleanName(ni.value); }
  function shareRoom() {
    const link = roomLink(code), text = `Join our race in The Long Race: room ${code}`;
    if ((navigator as any).share) { (navigator as any).share({ title: 'The Long Race', text, url: link }).catch(() => {}); return; }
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

  function submit(v: any) { const r = s?.cur; if (!r) return; sent = v; send({ t: 'ans', r: r.n, v }); render(true); }

  // ---------- input ----------
  app.addEventListener('click', e => {
    const b = (e.target as HTMLElement).closest('button') as HTMLButtonElement | null;
    if (!b || b.disabled) return;
    keepAwake();
    if (fr && b.dataset.a && fr.click(b.dataset.a, b)) return;
    const n = +(b.dataset.n || 0);
    switch (b.dataset.a) {
      case 'join': {
        const ci = document.getElementById('code') as HTMLInputElement | null;
        if (ci) code = cleanCode(ci.value);
        name = cleanName((document.getElementById('name') as HTMLInputElement).value) || name;
        if (code.length !== CODE_LEN) { error = 'The room code has ' + CODE_LEN + ' letters'; render(true); return; }
        if (!name) { error = 'Type your name first'; render(true); return; }
        localStorage.setItem(NAME, name); error = ''; join(); return;
      }
      case 'letter': keepName(); if (code.length < CODE_LEN) code += b.dataset.l; error = ''; render(true); return;
      case 'del': keepName(); code = code.slice(0, -1); render(true); return;
      case 'share': shareRoom(); return;
      case 'pace': send({ t: 'pace', p: n }); break;
      case 'color': send({ t: 'color' }); break;
      case 'start': send({ t: 'start' }); break;
      case 'again': send({ t: 'again' }); break;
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

  if (code.length === CODE_LEN && name) join(); else render(true);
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
