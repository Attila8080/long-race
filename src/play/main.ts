// The phone: a controller with big buttons. The TV does the talking; the phone shows your team's secrets
// and the one or two choices you have right now. Built for iPhone Safari first.

import { RelayClient, relayUrl, newRid, cleanCode, cleanName, CODE_LEN, CODE_ALPHABET } from '../net/relay';
import type { ToHost, ToPhone } from '../net/proto';
import type { State, Action, Team } from '../game/engine';
import { board, stormOdds, cityName, T, target, teamPlayers } from '../game/engine';
import { TEAMS, EVENTS, GIFTS, QUESTIONS, LINES } from '../game/content';
import { PhoneFriends } from './friends-ui';

const RID = 'longrace.rid', NAME = 'longrace.name';

export function startPhone(codeFromUrl: string) {
  document.body.className = 'phone';
  const app = document.createElement('div'); app.id = 'app'; document.body.appendChild(app);
  const status = document.createElement('div'); status.className = 'status'; status.hidden = true; document.body.appendChild(status);

  const rid = localStorage.getItem(RID) || newRid(); localStorage.setItem(RID, rid);
  // same web address as Brinkline, so a name typed there is offered here too
  let name = localStorage.getItem(NAME) || localStorage.getItem('brinkline.name') || '';
  let code = cleanCode(codeFromUrl);
  let s: State | null = null, offset = 0;
  let client: RelayClient | null = null;
  let error = '';
  let joined = false;
  let lastKey = '';
  let taps = 0, tapSent = 0, tapRound = '';
  const url = relayUrl(location.search);
  // friends, like Brinkline's: friend codes, who is online, invites into a race
  const fr: PhoneFriends | null = url ? new PhoneFriends(url, {
    name: () => name,
    room: () => (joined && client ? code : ''),
    inLobby: () => joined && !!s && s.phase.k === 'lobby',
    join: room => { code = cleanCode(room); if (!name) name = 'Player'; localStorage.setItem(NAME, name); joined = false; s = null; error = ''; join(); },
    redraw: () => render(),
  }) : null;

  const hostNow = () => Date.now() + offset;
  const me = () => (s ? s.players[rid] : undefined);
  const myTeam = (): Team | undefined => { const p = me(); return s && p && p.team >= 0 ? s.teams[p.team] : undefined; };
  const send = (m: ToHost) => client?.send(m);
  const actx = (x: Action) => send({ t: 'act', x });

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
        case 'error': error = e.msg; if (/No room|closed|not valid|full|left the game|Removed/.test(e.msg)) { joined = false; s = null; c.close(); } render(true); break;
        case 'msg': { const m = e.d as ToPhone; if (m && m.t === 'state' && m.s && (!s || m.s.v >= s.v || m.s.v < s.v - 500)) { s = m.s; offset = m.now - Date.now(); render(); } break; }
      }
    };
    c.open({ code, name, rid });
    history.replaceState(null, '', location.pathname + '?join=' + code + (new URLSearchParams(location.search).get('relay') ? '&relay=' + new URLSearchParams(location.search).get('relay') : ''));
    render(true);
  }

  // iPhones drop the connection when the screen locks; come straight back when it is unlocked
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') { client?.wake(); keepAwake(); } });
  addEventListener('pageshow', () => client?.wake());
  let lock: any = null;
  async function keepAwake() { try { if ('wakeLock' in navigator && !lock) { lock = await (navigator as any).wakeLock.request('screen'); lock.addEventListener('release', () => { lock = null; }); } } catch { /* not allowed yet */ } }
  // iOS: no double-tap zoom, no pinch
  document.addEventListener('gesturestart', e => e.preventDefault());
  let lastTouch = 0;
  document.addEventListener('touchend', e => { const n = Date.now(); if (n - lastTouch < 350 && !(e.target as HTMLElement).closest('input')) e.preventDefault(); lastTouch = n; }, { passive: false });

  // ---------- screens ----------
  function render(force = false) {
    // keep what is being typed in the name box
    const ni = document.getElementById('name') as HTMLInputElement | null; if (ni) name = ni.value.slice(0, 16);
    if (fr) fr.syncName(name);
    if (fr) fr.setStatus(!joined || !s ? 'menu' : s.phase.k === 'lobby' ? 'lobby' : 'match', !!s && s.phase.k === 'lobby');
    const html = fr && fr.view ? { key: 'fr', body: fr.screen() } : screen();
    const key = html.key + (fr ? fr.key() : '');
    if (!force && key === lastKey) { tick(); return; }
    if (!force && document.activeElement && document.activeElement.tagName === 'INPUT' && app.contains(document.activeElement)) { tick(); return; } // don't redraw under someone's typing
    lastKey = key;
    app.innerHTML = (fr ? fr.popupHtml() + (fr.view ? '' : fr.notesHtml()) : '') + html.body;
    tick();
  }

  function screen(): { key: string; body: string } {
    if (!joined || !s) {
      const needCode = !codeFromUrl || !!error;
      return {
        key: 'join' + error + joined + (needCode ? code : ''),
        body: `<div class="title"><h1>The Long Race</h1><p>Christmas Eve · a race around the world</p></div>
        <div class="card">
          ${needCode ? `<label class="fld">Room code: type it, or tap the letters shown on the TV</label>
            <div class="codebox" id="codebox">${Array.from({ length: CODE_LEN }, (_, i) => `<i class="${i === code.length ? 'cur' : ''}">${code[i] || ''}</i>`).join('')}</div>
            <input id="code" class="hidden-inp" maxlength="${CODE_LEN}" autocomplete="off" autocapitalize="characters" value="${code}" aria-label="Room code">
            <div class="letters">${CODE_ALPHABET.split('').map(ch => `<button class="lt" data-a="letter" data-l="${ch}">${ch}</button>`).join('')}<button class="lt del" data-a="del">⌫</button></div>` : ''}
          <label class="fld" for="name" style="margin-top:12px">Your name</label>
          <input id="name" class="inp" maxlength="16" autocomplete="off" value="${esc(name)}" placeholder="e.g. Grandma">
        </div>
        ${error ? `<p class="err">${esc(error)}</p>` : ''}
        <button class="big" data-a="join" ${client && !error ? 'disabled' : ''}>${client && !error ? 'Joining…' : 'Join the race'}</button>
        ${fr ? '<button class="big alt toggle" data-a="friends">Friends</button>' : ''}
        <p class="foot">Keep this page open. Your phone is your controller; the TV shows the board.</p>`,
      };
    }
    const p = me();
    if (!p) return { key: 'wait', body: `<div class="watch"><div class="tv">📺</div><p>Saying hello to the TV…</p></div>` };
    const ph = s.phase;
    if (ph.k === 'lobby' || p.team < 0) return lobby();
    const t = myTeam()!;
    const mine = 'team' in ph && ph.team === t.id;
    const head = header(t);
    const a = action(t, mine);
    return { key: head.key + '|' + a.key, body: head.body + `<div class="act">${a.body}</div>` + foot() };
  }

  function lobby() {
    const st = s!, p = me()!;
    const inRace = st.phase.k !== 'lobby';
    const teams = st.teams.filter(t => !inRace || st.order.includes(t.id));
    const why = st.phase.k === 'lobby' ? canStartLocal(st) : 'The race has started: pick a team to join it';
    const body = `<div class="title"><h1>The Long Race</h1><p>Hi ${esc(p.name)}! Pick your team.</p></div>
      <div class="teams">${teams.map(t => {
        const d = TEAMS[t.id], ps = teamPlayers(st, t.id);
        return `<button class="teambtn ${p.team === t.id ? 'mine' : ''}" style="--c:${d.color};--d:${d.dark}" data-a="team" data-n="${t.id}">
          <b>${d.name}</b><span>with ${d.companion}</span><i>${ps.length ? ps.map(x => esc(x.name)).join(', ') : t.bot ? 'Computer' : 'nobody yet'}</i></button>`;
      }).join('')}</div>
      ${!inRace ? `<button class="big" data-a="start" ${why ? 'disabled' : ''}>Start the race<small>${why ? esc(why) : 'Everyone in? Off we go!'}</small></button>` : ''}
      <button class="big alt toggle" data-a="share">Share the room link</button>
      ${p.team >= 0 && !inRace ? `<div class="ai-says"><b>${TEAMS[p.team].companion}:</b> ${esc(LINES[TEAMS[p.team].companion].greeting)}</div>` : ''}
      ${foot()}`;
    return { key: 'lobby' + st.v, body };
  }
  function canStartLocal(st: State) {
    const any = st.teams.some(t => t.bot || teamPlayers(st, t.id).length);
    if (!any) return 'Pick a team first';
    if (Object.values(st.players).some(p => p.team < 0 && p.online)) return 'Waiting for everyone to pick a team';
    return '';
  }

  function header(t: Team) {
    const st = s!;
    const d = TEAMS[t.id];
    const goal = target(t);
    const dests = t.dests.map(c => {
      const done = t.delivered.includes(c), next = !done && board.cities[c] === goal;
      return `<div class="dest ${done ? 'done' : ''} ${next ? 'next' : ''}">${done ? '✓ ' : '🎁 '}${esc(cityName(c))}</div>`;
    }).join('');
    const home = t.delivered.length === t.dests.length;
    const gifts = t.gifts.map(g => GIFTS.find(x => x.id === g)!).map(g => `<span>${esc(g.title)}</span>`).join(', ');
    const flags = [t.skip ? '❄️ snowed in' : '', t.frozen ? '🧊 frozen' : '', t.fog ? '🌫️ fog' : '', t.cap ? '🦌 strike' : '', t.offline ? '📴 AI offline' : '', t.shield ? '🛡️ shield' : ''].filter(Boolean).join(' · ');
    const body = `<div class="bar" style="--team:${d.color}"><b>${d.name}</b><span class="me">${esc(me()!.name)}</span></div>
      <div class="card"><label class="fld">${home ? 'All delivered! Now fly home to the North Pole ⭐' : 'Your secret destinations'}</label><div class="dests">${dests}</div></div>
      <div class="stats"><span style="color:var(--ai)">${d.companion}</span><span class="pips">${[0, 1, 2, 3, 4].map(i => `<i class="${i < t.charges ? 'on' : ''}"></i>`).join('')}</span>
        <span>trust</span><span class="meter"><i style="width:${t.reliance}%"></i></span></div>
      ${gifts || flags ? `<div class="stats">${gifts ? '🎁 ' + gifts : ''}${gifts && flags ? ' · ' : ''}${flags}</div>` : ''}`;
    return { key: [t.id, t.dests.join(), t.delivered.join(), t.charges, t.reliance, t.gifts.join(), flags, me()!.name].join('/'), body };
  }

  function action(t: Team, mine: boolean): { key: string; body: string } {
    const st = s!, ph = st.phase, d = TEAMS[t.id], comp = d.companion;
    const now = hostNow();
    const cur = 'team' in ph ? st.teams[ph.team] : null;
    switch (ph.k) {
      case 'intro': return { key: 'intro', body: `<div class="prompt">The race begins!</div><p class="sub">Fly through your three cities above (in any order), then home to the North Pole.</p><div class="ai-says"><b>${comp}:</b> ${esc(LINES[comp].greeting)}</div>` };
      case 'roll':
        if (!mine) break;
        return {
          key: 'roll' + t.gifts.join(),
          body: `<div class="prompt">Your turn!</div>
            <button class="big" data-a="roll" style="font-size:40px;padding:34px">🎲 ROLL</button>
            ${t.gifts.length ? `<label class="fld">Play a gift first?</label><div class="gifts">${t.gifts.map(g => { const x = GIFTS.find(y => y.id === g)!; return `<button class="gift" data-a="gift" data-g="${g}">${esc(x.title)}<small>${esc(x.text)}</small></button>`; }).join('')}</div>` : ''}
            <p class="sub" data-until="${ph.until}" data-fmt="Auto-roll in {s}s"></p>`,
        };
      case 'dice':
        if (!mine) break;
        if (now < ph.until) return { key: 'spin' + ph.dice.join(), body: `<div class="prompt">Rolling…</div><div class="watch"><div class="tv">🎲</div></div>` };
        return {
          key: 'dice' + ph.total + ph.canPower,
          body: `<div class="prompt">You rolled ${ph.total}!</div>${ph.note ? `<p class="sub">${esc(ph.note)}</p>` : ''}
            ${ph.canPower ? `<div class="ai-says"><b>${comp}:</b> ${ph.total <= 2 ? esc(LINES[comp].adviseWait) + ' Want me to reroll?' : 'I can help. It costs one power and you\'ll lean on me a bit more.'}</div>
              <button class="big ai" data-a="reroll">Reroll<small>${comp} uses 1 power</small></button>
              <button class="big ai" data-a="boost">+2 spaces<small>${comp} uses 1 power</small></button>` : ''}
            <button class="big" data-a="go">Go!</button>`,
        };
      case 'choose': {
        if (!mine) break;
        return {
          key: 'choose' + ph.options.map(o => o.to).join() + ph.steps,
          body: `<div class="prompt">Which way?</div><p class="sub">${ph.steps} space${ph.steps === 1 ? '' : 's'} to fly</p>
            <div class="opts">${ph.options.map((o, i) => `<button class="opt ${o.advised ? 'adv' : ''}" data-a="pick" data-n="${o.to}">${'ABC'[i] || i + 1}: ${esc(o.label)}${o.advised ? `<span class="tag">${comp} says this way</span>` : ''}</button>`).join('')}</div>
            <p class="sub" data-until="${ph.until}" data-fmt="${comp} picks in {s}s"></p>`,
        };
      }
      case 'storm': {
        if (!mine) break;
        if (ph.rolling) return { key: 'stormroll' + ph.pushes, body: `<div class="prompt">${ph.crashed && now > ph.until - 500 ? '💥 Crash!' : 'Pushing through…'}</div><div class="watch"><div class="tv">⛈️</div><p>Watch the TV</p></div>` };
        const p = stormOdds(ph.pushes), good = p >= 0.6;
        return {
          key: 'storm' + ph.pushes + ph.banked,
          body: `<div class="prompt">⛈️ Storm!</div><p class="sub">Extra spaces so far: <b style="color:var(--gold)">${ph.banked}</b>. Crash and you lose them and get blown back.</p>
            <div class="ai-says"><b>${comp}:</b> P(clear sky) = ${p.toFixed(2)}. ${esc(LINES[comp][good ? 'goodOdds' : 'badOdds'])}</div>
            <button class="big ai" data-a="push">Push on!</button>
            <button class="big" data-a="stop">${ph.banked ? `Land now (+${ph.banked})` : 'Land now'}</button>`,
        };
      }
      case 'question': {
        if (!mine) break;
        const q = QUESTIONS[ph.q];
        return { key: 'q' + ph.q + ph.answer, body: `<div class="prompt">${esc(q.q)}</div><p class="sub">Right answer = 2 extra spaces</p>` + answers(q, ph.answer, 'answer') };
      }
      case 'mini': return mini(ph);
      case 'miniResult': return { key: 'mres', body: `<div class="watch"><div class="tv">🏆</div><p>${ph.winner >= 0 ? `${esc(st.teams[ph.winner].name)} win this challenge!` : 'A tie!'}</p></div>` };
      case 'over': {
        const w = st.teams[ph.winner];
        return { key: 'over', body: `<div class="prompt">${w.id === t.id ? '🎉 You won!' : `${esc(w.name)} won!`}</div><div class="ai-says"><b>${comp}:</b> ${esc(w.id === t.id ? LINES[comp].teamWins : LINES[comp].fallingBehind)}</div><p class="sub">The TV can start a new game.</p>` };
      }
      case 'card': {
        const c = EVENTS.find(e => e.id === ph.card)!;
        return { key: 'card' + ph.card + ph.team, body: `<div class="watch"><div class="tv">🃏</div><p><b>${esc(cur!.name)}</b> drew <b>${esc(c.title)}</b></p><p>${esc(c.text)}</p></div>` };
      }
    }
    // not our move: say what is happening
    let what = 'Watch the TV';
    if (cur) what = `${cur.name}'s turn`;
    if (ph.k === 'banner') what = ph.text;
    return { key: 'watch' + what, body: `<div class="watch"><div class="tv">📺</div><p>${esc(what)}</p></div>` };
  }

  function answers(q: { a: string[]; ok: number }, chosen: number, act: string) {
    return `<div class="opts">${q.a.map((a, i) => `<button class="opt ${chosen >= 0 && chosen !== 99 ? (i === q.ok ? 'right' : i === chosen ? 'wrong' : 'wrong') : ''}" data-a="${act}" data-n="${i}" ${chosen >= 0 ? 'disabled' : ''}>${esc(a)}</button>`).join('')}</div>`;
  }

  function mini(ph: Extract<State['phase'], { k: 'mini' }>): { key: string; body: string } {
    const round = s!.round + ph.game;
    if (tapRound !== round) { tapRound = round; taps = 0; tapSent = 0; }
    if (ph.step === 'intro') return { key: 'mintro' + round, body: `<div class="prompt">${ph.game === 'tap' ? '👆 Tap Race!' : '❓ Christmas Quiz!'}</div><p class="sub">${ph.game === 'tap' ? 'Get ready to tap the big button as fast as you can!' : 'Everyone answers on their own phone. Be quick!'}</p><div class="watch"><div class="tv" data-until="${ph.until}" data-fmt="{s}"></div></div>` };
    if (ph.game === 'tap') {
      if (ph.step === 'play') return { key: 'tap' + round, body: `<button class="tap" data-a="tap">TAP!<small id="taps">${taps}</small></button><p class="sub" data-until="${ph.until}" data-fmt="{s}s left"></p>` };
      return { key: 'tapdone' + round, body: `<div class="watch"><div class="tv">⏱️</div><p>You tapped ${taps} times!</p></div>` };
    }
    const q = QUESTIONS[ph.q[ph.qi]];
    const mineA = rid in ph.answers ? ph.answers[rid] : -1;
    if (ph.step === 'reveal') return { key: 'qr' + round + ph.qi, body: `<div class="prompt">${mineA === q.ok ? '✅ Right!' : mineA >= 0 ? '❌ Not quite' : '⏰ Too slow!'}</div><p class="sub">Answer: ${esc(q.a[q.ok])}</p>` };
    return { key: 'qp' + round + ph.qi + mineA, body: `<div class="prompt">${esc(q.q)}</div>` + (mineA >= 0 ? `<div class="watch"><p>Answer locked in! Watch the TV.</p></div>` : answers(q, -1, 'quiz')) + `<p class="sub" data-until="${ph.until}" data-fmt="{s}s"></p>` };
  }

  function foot() {
    return `<p class="foot">${fr ? '<button data-a="friends">Friends</button> · ' : ''}${s && s.phase.k === 'lobby' ? '<button data-a="rename">Change name</button> · ' : ''}Room ${esc(code)}</p>`;
  }

  // the name box keeps what was typed while letters are picked
  function keepName() { const ni = document.getElementById('name') as HTMLInputElement | null; if (ni) name = cleanName(ni.value); }
  let shareNote = 0;
  function shareRoom() {
    const link = roomLink(code), text = `Join our race in The Long Race: room ${code}`;
    if ((navigator as any).share) { (navigator as any).share({ title: 'The Long Race', text, url: link }).catch(() => {}); return; }
    navigator.clipboard?.writeText(link).then(() => { shareNote = Date.now(); const b = app.querySelector('[data-a=share]'); if (b) b.textContent = 'Link copied!'; }).catch(() => {});
  }
  // typing a code with the keyboard works too: tapping the boxes opens it
  app.addEventListener('click', e => { if ((e.target as HTMLElement).closest('#codebox')) (document.getElementById('code') as HTMLInputElement | null)?.focus(); });
  app.addEventListener('input', e => {
    const el = e.target as HTMLInputElement;
    if (el.id === 'code') { keepName(); code = cleanCode(el.value); render(true); const ci = document.getElementById('code') as HTMLInputElement | null; ci?.focus(); }
  });

  // countdowns
  function tick() {
    for (const el of app.querySelectorAll<HTMLElement>('[data-until]')) {
      const left = Math.max(0, Math.ceil((+el.dataset.until! - hostNow()) / 1000));
      el.textContent = el.dataset.fmt!.replace('{s}', String(left));
    }
  }
  setInterval(() => render(), 250);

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
      case 'team': send({ t: 'team', team: n }); break;
      case 'start': send({ t: 'start' }); break;
      case 'rename': joined = false; client?.close(); client = null; s = null; codeFromUrl = code; render(true); break;
      case 'roll': actx({ a: 'roll' }); break;
      case 'gift': actx({ a: 'gift', id: b.dataset.g! }); break;
      case 'reroll': actx({ a: 'power', p: 'reroll' }); break;
      case 'boost': actx({ a: 'power', p: 'boost' }); break;
      case 'go': actx({ a: 'go' }); break;
      case 'pick': actx({ a: 'pick', to: n }); break;
      case 'push': actx({ a: 'push' }); break;
      case 'stop': actx({ a: 'stop' }); break;
      case 'answer': actx({ a: 'answer', i: n }); break;
      case 'quiz': actx({ a: 'quiz', i: n }); break;
      default: return;
    }
    b.disabled = true; // one tap is enough; the next state from the TV redraws the screen
  });
  // the tap race counts every finger, as fast as they come
  app.addEventListener('pointerdown', e => {
    const b = (e.target as HTMLElement).closest('.tap') as HTMLElement | null; if (!b) return;
    e.preventDefault(); taps++;
    const c = document.getElementById('taps'); if (c) c.textContent = String(taps);
    b.classList.add('hit'); setTimeout(() => b.classList.remove('hit'), 60);
  });
  setInterval(() => { if (taps !== tapSent && s?.phase.k === 'mini') { tapSent = taps; actx({ a: 'tap', n: taps }); } }, 200);
  app.addEventListener('keydown', e => { if (e.key === 'Enter' && (e.target as HTMLElement).tagName === 'INPUT') (app.querySelector('[data-a=join]') as HTMLButtonElement)?.click(); });

  // start: straight in if we know the code and the name
  if (code.length === CODE_LEN && name) join(); else render(true);
}

function roomLink(code: string) {
  const u = new URL(location.href); u.search = ''; u.hash = '';
  u.searchParams.set('join', code);
  const r = new URLSearchParams(location.search).get('relay'); if (r) u.searchParams.set('relay', r);
  return u.toString();
}

function esc(s: string) { return s.replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]!)); }
