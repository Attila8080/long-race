// 1000 to 1 on the phone: join with the code on the TV, then answer each puzzle privately.
// Inputs: big A-D buttons, a number keypad, letter tiles, or a keyboard for typed answers.
// From rung 100 on, the phone asks before every rung: save your score, or play on?

import { RelayClient, relayUrl, newRid, cleanCode, CODE_LEN, CODE_ALPHABET } from '../net/relay';
import type { ToHost, ToPhone } from './host';
import { esc } from './host';
import { State, Player, list, points, COLORS, COLOR_NAMES, SAVE_FROM, MAX_PLAYERS, STAGES, stageOf, standings, inPlay } from './engine';
import { inputFor, tilesFor, clean, cleanNumber } from './check';
import { artFile } from './art';
import { unlock, sfx } from './audio';

const RID = 'thousand.rid', NAME = 'thousand.name';

export function startPhone(codeFromUrl: string) {
  document.body.className = 'phone kphone';
  const bg = artFile('T4_phone');
  if (bg) document.body.style.background = `linear-gradient(rgba(18,5,9,.55),rgba(18,5,9,.85)),url(${bg}) center top/cover no-repeat,#120509`;
  const app = document.createElement('div'); app.id = 'app'; document.body.appendChild(app);
  const status = document.createElement('div'); status.className = 'status'; status.hidden = true; document.body.appendChild(status);

  const rid = localStorage.getItem(RID) || newRid(); localStorage.setItem(RID, rid);
  let name = localStorage.getItem(NAME) || localStorage.getItem('longrace.name') || '';
  let code = cleanCode(codeFromUrl);
  let s: State | null = null, offset = 0, client: RelayClient | null = null, joined = false, error = '', lastKey = '';
  // what this phone is putting together before it sends it
  let draftStep = -1, draft = '', tilesUsed: number[] = [], sentStep = -1, sentText = '';
  const url = relayUrl(location.search);
  const me = (): Player | undefined => (s ? s.players[rid] : undefined);
  const send = (m: ToHost) => client?.send(m);
  const hostNow = () => Date.now() + offset;

  function join() {
    if (!url) { error = 'This game has no server address yet.'; render(true); return; }
    client?.close();
    const c = new RelayClient(url); client = c;
    c.onEvent = e => {
      switch (e.k) {
        case 'welcome': joined = true; error = ''; status.hidden = true; send({ t: 'hello', rid, name }); sfx('join'); break;
        case 'host': send({ t: 'hello', rid, name }); status.hidden = true; break;
        case 'gone': if (e.id === c.host) { status.textContent = 'Waiting for the TV…'; status.hidden = false; } break;
        case 'down': status.textContent = 'Reconnecting…'; status.hidden = false; break;
        case 'error': error = e.msg; if (/No room|closed|not valid|full|left the game/.test(e.msg)) { joined = false; s = null; c.close(); } render(true); break;
        case 'msg': {
          const m = e.d as ToPhone; if (!m) break;
          if (m.t === 'full') { error = `This show is full (${MAX_PLAYERS} players).`; joined = false; s = null; c.close(); render(true); break; }
          if (m.t === 'state' && m.s) {
            if ((m.s as any).game !== '1000to1') { error = 'That code is for a different game.'; joined = false; s = null; c.close(); render(true); break; }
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
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') client?.wake(); });
  addEventListener('pageshow', () => client?.wake());

  // ---------- screens ----------
  function render(force = false) {
    const ni = document.getElementById('name') as HTMLInputElement | null; if (ni) name = ni.value.slice(0, 16);
    const v = screen();
    if (!force && v.key === lastKey) { tick(); return; }
    if (!force && document.activeElement?.tagName === 'INPUT' && app.contains(document.activeElement) && v.key.startsWith(lastKey.split('#')[0])) { tick(); return; }
    lastKey = v.key; app.innerHTML = v.body; tick();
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
    const st = p.status === 'in' ? (rung > SAVE_FROM ? '♥'.repeat(Math.max(0, p.lives)) : 'playing on') : p.status === 'saved' ? 'saved' : 'out';
    return `<div class="kbar" style="--c:${COLORS[p.color]}"><i class="kdot"></i><b>${esc(p.name)}</b><span>${s!.phase.k === 'lobby' ? '' : `${p.score} pts · ${st}`}</span></div>`;
  }

  function screen(): { key: string; body: string } {
    if (!joined || !s) {
      const needCode = !codeFromUrl || !!error;
      return {
        key: 'join' + error + joined + (needCode ? code : ''),
        body: `<div class="title"><h1 class="ktitle">1000 to 1</h1><p>How many in a thousand would get it right?</p></div>
        <div class="card">
          ${needCode ? `<label class="fld">Room code: tap the letters shown on the TV</label>
            <div class="codebox">${Array.from({ length: CODE_LEN }, (_, i) => `<i class="${i === code.length ? 'cur' : ''}">${code[i] || ''}</i>`).join('')}</div>
            <div class="letters">${CODE_ALPHABET.split('').map(ch => `<button class="lt" data-a="letter" data-l="${ch}">${ch}</button>`).join('')}<button class="lt del" data-a="del">⌫</button></div>` : ''}
          <label class="fld" for="name" style="margin-top:12px">Your name</label>
          <input id="name" class="inp" maxlength="16" autocomplete="off" value="${esc(name)}" placeholder="e.g. Grandma">
        </div>
        ${error ? `<p class="err">${esc(error)}</p>` : ''}
        <button class="big" data-a="join" ${client && !error ? 'disabled' : ''}>${client && !error ? 'Taking your seat…' : 'Take my seat'}</button>
        <p class="foot">Keep this page open. Your phone is your answer pad; the TV shows the theatre.</p>`,
      };
    }
    const p = me();
    if (!p) return { key: 'wait', body: `<div class="watch"><p>Finding your seat…</p></div>` };
    const ph = s.phase, r = s.cur;
    switch (ph.k) {
      case 'lobby': return {
        key: 'lobby' + p.color + list(s).length + p.name,
        body: bar(p) + `<div class="card center"><p class="sub">Your seat in the theatre</p><div class="bigdot" style="--c:${COLORS[p.color]}"></div><p class="prompt">You're the ${COLOR_NAMES[p.color].toLowerCase()} dot</p>
          <button class="big alt toggle" data-a="color">Change colour</button></div>
          <div class="card rules"><b>How it works</b><p>${s.ladder.length} puzzles, from ones 900 in 1,000 people get right down to ones only 1 in 1,000 gets. Harder rungs score more.</p>
          <p>You have ${s.settings.lives} ${s.settings.lives === 1 ? 'life' : 'lives'} until rung 100. After that, before every puzzle you choose: <b>save</b> your score, or <b>play on</b>. A wrong answer then ends your game and halves your score. You get one pass.</p></div>
          <button class="big" data-a="start">Raise the curtain</button><p class="foot">${list(s).length} of ${MAX_PLAYERS} seats taken. Anyone can start.</p>`,
      };
      case 'intro': return { key: 'intro', body: bar(p) + `<div class="prompt huge">Find your dot</div><p class="sub lg">You're sitting among 1,000 people in the theatre on the TV. The show is about to start.</p>` };
      case 'decide': {
        const rung = s.ladder[s.step];
        if (p.status !== 'in') return { key: 'decide-watch' + p.status, body: bar(p) + watching(p) };
        const c = ph.choice[rid];
        return {
          key: 'decide' + s.step + (c || ''),
          body: bar(p) + `<p class="sub">${rung === SAVE_FROM ? 'From here, one wrong answer ends your game.' : 'Next puzzle'}</p>
            <div class="prompt huge">Only ${rung} in 1,000</div><p class="sub lg">worth ${points(rung)} points · <span id="clock" class="clock"></span></p>
            ${c ? `<div class="card center"><p class="prompt">${c === 'save' ? `You saved ${p.score} points` : 'You\u2019re playing on!'}</p><p class="sub">Waiting for the others…</p></div>`
              : `<button class="big alt" data-a="save">Save my ${p.score} points<small>and stop playing</small></button>
                 <button class="big" data-a="go">Play on<small>${p.passUsed ? 'wrong answer: out, score halved' : 'you still have your pass'}</small></button>`}`,
        };
      }
      case 'ask': return ask(p);
      case 'reveal': return reveal(p);
      case 'over': {
        const st = standings(s), place = st.findIndex(x => x.rid === rid) + 1;
        return { key: 'over' + place + p.score, body: bar(p) + `<div class="prompt huge">${place === 1 ? 'You won!' : 'You came ' + ordinal(place)}</div><p class="sub lg">${p.score} points${p.best ? ` · your hardest: ${p.best} in 1,000` : ''}</p>
          <div class="card">${st.map((x, i) => `<div class="row3"><i class="kdot" style="--c:${COLORS[x.color]}"></i><span>${i + 1}. ${esc(x.name)}</span><b>${x.score}</b></div>`).join('')}</div>
          <button class="big" data-a="again">Play again</button>` };
      }
    }
  }

  function watching(p: Player) {
    return `<div class="card center"><p class="prompt">${p.status === 'saved' ? `You saved ${p.score} points` : 'You\u2019re out'}</p><p class="sub">You can still play along for fun. Watch the TV.</p></div>`;
  }

  function ask(p: Player): { key: string; body: string } {
    const r = s!.cur!, pz = r.puzzle, how = inputFor(pz), crowd = p.status !== 'in';
    if (draftStep !== r.n) { draftStep = r.n; draft = ''; tilesUsed = []; }
    const head = `<div class="kchip">Only ${r.rung} in 1,000 · ${points(r.rung)} pts · <span id="clock" class="clock"></span></div>
      ${crowd ? '<p class="sub">Playing along for fun</p>' : ''}<div class="kq">${esc(pz.q)}</div>${pz.rebus ? `<div class="krebus">${rebusHtml(pz.rebus)}</div>` : ''}`;
    if (sentStep === r.n || r.answers[rid]) return { key: 'sent' + r.n, body: bar(p) + head + `<div class="card center"><p class="prompt">${sentText === 'PASS' || r.answers[rid]?.pass ? 'You passed' : 'Locked in'}</p>${sentText && sentText !== 'PASS' ? `<p class="kans">${esc(sentText)}</p>` : ''}<p class="sub">Look at the TV…</p></div>` };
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
    const msg = res === 'right' ? `<div class="kres ok">Right! +${points(r.rung)}</div>`
      : res === 'pass' ? `<div class="kres">Passed</div>`
      : res === 'crowd-right' ? `<div class="kres ok">You'd have got it!</div>`
      : res === 'crowd-wrong' ? `<div class="kres">Not this time</div>`
      : res === 'wrong' || res === 'none' ? `<div class="kres bad">${res === 'none' ? 'No answer' : 'Wrong'}${p.status === 'out' ? ': you\u2019re out' : p.lives > 0 ? ` · ${p.lives} ${p.lives === 1 ? 'life' : 'lives'} left` : ''}</div>${p.status === 'out' ? `<p class="sub">Your score is halved to ${p.score}.</p>` : ''}`
      : `<div class="kres">Watching</div>`;
    return { key: 'rev' + r.n + res, body: bar(p) + msg + `<div class="card"><p class="sub">The answer</p><p class="kans">${esc(r.puzzle.a)}</p><p>${esc(r.puzzle.explain)}</p></div>
      <p class="sub">${STAGES[stageOf(r.rung)]} · ${inPlay(s!).length} still playing</p>` };
  }

  // ---------- taps ----------
  app.addEventListener('click', e => {
    unlock();
    const b = (e.target as HTMLElement).closest('button') as HTMLButtonElement | null; if (!b || b.disabled) return;
    const r = s?.cur;
    switch (b.dataset.a) {
      case 'letter': if (code.length < CODE_LEN) code += b.dataset.l; render(true); return;
      case 'del': code = code.slice(0, -1); render(true); return;
      case 'join': {
        name = ((document.getElementById('name') as HTMLInputElement)?.value || '').trim().slice(0, 16);
        if (code.length < CODE_LEN) { error = 'Type the 4-letter code from the TV.'; render(true); return; }
        if (!name) { error = 'Type your name first.'; render(true); return; }
        localStorage.setItem(NAME, name); error = ''; codeFromUrl = code; join(); return;
      }
      case 'color': send({ t: 'color' }); return;
      case 'start': send({ t: 'start' }); return;
      case 'again': send({ t: 'again' }); return;
      case 'save': send({ t: 'decide', c: 'save' }); return;
      case 'go': send({ t: 'decide', c: 'go' }); return;
      case 'pick': if (r) { const i = +b.dataset.i!; sentStep = r.n; sentText = 'ABCD'[i] + '. ' + r.puzzle.choices![i]; send({ t: 'ans', n: r.n, v: i }); render(true); } return;
      case 'key': { const k = b.dataset.k!; draft = k === '⌫' ? draft.slice(0, -1) : (draft + k).slice(0, 20); render(); return; }
      case 'tile': if (r) { const i = +b.dataset.i!; tilesUsed.push(i); draft += tilesFor(r.puzzle)[i]; render(); } return;
      case 'untile': tilesUsed.pop(); draft = draft.slice(0, -1); render(); return;
      case 'pass': if (r) { sentStep = r.n; sentText = 'PASS'; send({ t: 'pass', n: r.n }); render(true); } return;
      case 'send': {
        if (!r) return;
        const ti = document.getElementById('typed') as HTMLInputElement | null; if (ti) draft = ti.value;
        if (!draft.trim()) return;
        sentStep = r.n; sentText = draft.trim(); send({ t: 'ans', n: r.n, v: draft.trim() }); render(true); return;
      }
    }
  });
  app.addEventListener('input', e => {
    const t = e.target as HTMLInputElement;
    if (t.id === 'typed') { draft = t.value; const pv = document.getElementById('preview'); if (pv && s?.cur) pv.textContent = draft.trim() ? 'Reads as: ' + (inputFor(s.cur.puzzle) === 'number' ? cleanNumber(draft) : clean(draft).toUpperCase()) : ''; }
    if (t.id === 'name') name = t.value;
  });
  app.addEventListener('keydown', e => { if (e.key === 'Enter' && (e.target as HTMLElement).id === 'typed') (app.querySelector('[data-a=send]') as HTMLButtonElement | null)?.click(); });

  if (code && name) { join(); } else render(true);
}

function rebusHtml(spec: string) {
  return spec.split('/').map(l => l.trim() === '___' ? '<hr>' : `<div>${l.includes('|') ? l.split('|').map(esc).join('<span class="sep">|</span>') : esc(l).replace(/ {3}/g, '&emsp;&emsp;')}</div>`).join('');
}
function ordinal(n: number) { const s = ['th', 'st', 'nd', 'rd'], v = n % 100; return n + (s[(v - 20) % 10] || s[v] || s[0]); }
