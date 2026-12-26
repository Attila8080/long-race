// The Long Race on the phone: your team, your secret cities, the dice, the forks, storms, gift cards,
// your companion's powers, the team questions, the mini-games, a little map, and Dad's 8-bit head
// (with his voice when it's about your team). Joining and reconnecting work exactly as in the other games.

import { Sure, holdTaps } from '../steady';
import { RelayClient, relayUrl, newRid, cleanCode, CODE_LEN, CODE_ALPHABET } from '../net/relay';
import type { ToHost, ToPhone, HostApi } from './host';
import { esc } from './host';
import { State, Team, Player, wording, playersOf, captain, cityName, target, remaining, stormOdds, standings, humans, board, dist, botName, MAX_PLAYERS, MAX_TEAM, MAX_GIFTS, type Action } from './engine';
import { GIFTS, WORDS, LENGTHS, TIMES, LEVELS, SKILLS, THEME_CHOICES, card as eventCard, giftTitle, type GiftId } from './content';
import { W, H, wraps } from './map';
import qrcode from 'qrcode-generator';
import { artFile } from './art';
import { unlock, sfx, voice, preload, hasAudio } from './audio';
import { unlock as tvUnlock, setMusic } from './tv-audio';
import { Renderer } from './render';
import { oldBoard, speakerFoot, OLD_ACTS } from '../party/older';
import { lineFor, allVoiceIds, faceAt, faceLength, drawFace, faceImg, talkFor, FACE_W, FACE_H } from './dad';
import { follow, nameFromUrl, handName, rememberName, switchCardPhone, myName, joinedAs, gameGone, codeWords } from '../handoff';
import { doorHtml, type OpenSeat } from '../seat';
import { linkNote, linkWords } from '../linknote';
import { kickHtml } from '../kick';
import { PACKS, packOf } from '../pack';
const DIR = 'race/'; // this game's folder

const RID = 'race.rid', NAME = 'race.name';

export function startPhone(codeFromUrl: string, host?: HostApi) {
  document.body.className = 'phone rphone';
  const bg = artFile('R2_phonebg');
  if (bg) document.body.style.background = `linear-gradient(rgba(14,26,51,.55),rgba(14,26,51,.88)),url(${bg}) center top/cover no-repeat,#0E1A33`;
  const app = document.createElement('div'); app.id = 'app'; document.body.appendChild(app);
  const status = document.createElement('div'); status.className = 'status'; status.hidden = true; document.body.appendChild(status);
  const mini = document.createElement('canvas'); mini.className = 'rmap';
  const face = document.createElement('canvas'); face.className = 'face'; face.width = FACE_W * 6; face.height = FACE_H * 6;

  const rid = localStorage.getItem(RID) || newRid(); localStorage.setItem(RID, rid);
  let name = myName() || localStorage.getItem(NAME) || localStorage.getItem('snakes.name') || localStorage.getItem('longrace.name') || '';
  // coming from another game with everyone: the name comes along
  const carried = host ? handName() : nameFromUrl(); if (carried) { name = carried; localStorage.setItem(NAME, name); }
  let code = cleanCode(codeFromUrl);
  let s: State | null = null, offset = 0, client: RelayClient | null = null, joined = false, error = '', lastKey = '';
  let picking: '' | 'pick' = '', sent = '', taps = 0, tapSent = 0, tapAt = 0, tapKey = '';
  let door: OpenSeat[] | null = null; // the seats a latecomer can have, while this phone hasn't one
  linkNote(status, () => client);
  const url = relayUrl(location.search);
  const me = (): Player | undefined => (s ? s.players[rid] : undefined);
  const myTeam = (): Team | undefined => { const p = me(); return s && p && p.team >= 0 ? s.teams[p.team] : undefined; };
  const send = (m: ToHost) => client?.send(m);
  // a move or an answer the host didn't hear is sent again, for as long as the race stands where it stood
  const sure = new Sure<ToHost>(send, () => joined && !!client?.connected, () => send({ t: 'hello', rid, name }));
  const spot = () => { const ph: any = s!.phase; return [ph.k, s!.round, ph.team, ph.step, ph.n, ph.qi, ph.pushes, ph.rolling, ph.total, ph.note, ph.steps, ph.bonus, myTeam()?.gifts, myTeam()?.charges].join(); };
  const doAct = (x: Action) => { const at = s ? spot() : ''; sure.do({ t: 'act', x }, () => { const ph = s?.phase; return !!ph && spot() === at && !((ph.k === 'question' || ph.k === 'mini') && rid in ph.answers); }); };
  const hostNow = () => Date.now() + offset;
  let wantJoin = false, hostTick = '';
  // no TV: the world map, with everything a TV would show on it, stays at the top of this phone
  let tv = true; // the host says whether a big screen shows the race
  const show = new Renderer(document.createElement('canvas'), () => ({ s: s!, code: '', joinUrl: '', netError: '', offset }), true);
  const top = oldBoard<State>(app, {
    tv: show, onto: g => { show.ctx = g; }, rid, now: hostNow, loud: !!host, hush: () => { setMusic('off'); },
    busy: () => !!app.querySelector('[data-a=ans],[data-a=mq],[data-a=tap]'),
    crop: (_st, me) => (me.busy || switchOpen || ending ? null : [0, 0, W, H]),
    over: g => { if (s && ['roll', 'dice', 'choose', 'moving'].includes(s.phase.k)) rings(g, false); }, // where this team is going is for this phone only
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
          if (m.t === 'full') { error = `This race is full (${MAX_PLAYERS} players, or every team has ${MAX_TEAM}).`; joined = false; s = null; c.close(); render(true); break; }
          if (m.t === 'state' && m.s && door && !m.s.players[rid]) break; // still at the door
          if (m.t === 'state' && m.s) {
            if ((m.s as any).game !== 'race') { error = 'That code is for a different game.'; joined = false; s = null; c.close(); render(true); break; }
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
  let soundReady = false, heard = '', dadHeard = 0, delivered = -1;
  const talkMs = new Map<number, number>();
  function soundOn() { unlock(); tvUnlock(); if (!soundReady) { soundReady = true; preload(allVoiceIds().filter(hasAudio)); } }
  const xmas = () => s?.theme === 'xmas';
  function sounds() {
    const p = me(), t = myTeam(); if (!s || !p || !t) return;
    const ph = s.phase, mine = 'team' in ph && ph.team === t.id;
    const k = ph.k + ':' + ('team' in ph ? ph.team : '') + ':' + ((ph as any).until || '') + ':' + ((ph as any).step || '');
    if (k !== heard) {
      const was = heard.split(':'); heard = k;
      if (ph.k === 'roll' && mine && (was[0] !== 'roll' || was[1] !== String(t.id))) { sfx('turn'); try { navigator.vibrate?.(200); } catch { /* */ } }
      if (ph.k === 'dice' && mine && !loud()) sfx('roll');
      if (ph.k === 'question' && ph.step === 'reveal' && mine) sfx(ph.ok ? 'right' : 'wrong');
      if (ph.k === 'mini' && ph.step === 'intro') sfx('ask');
      if (ph.k === 'over' && ph.winner === t.id && !loud()) sfx('win');
    }
    if (delivered >= 0 && t.delivered.length > delivered) sfx('ladder');
    delivered = t.delivered.length;
    const d = s.dad;
    if (d && d.n !== dadHeard) {
      dadHeard = d.n;
      const at = hostNow() - d.at, rx = lineFor(d.mood, d.team + ':' + d.n, hasAudio, xmas());
      let len = 0;
      if (d.rid === rid && at < 3000) len = voice(rx.voice, Math.max(0, 0.68 - at / 1000));
      talkMs.set(d.n, (len || talkFor(rx.text)) * 1000);
    }
  }
  function dadCard(): string {
    const d = s?.dad; if (!d || !s) return '';
    const rx = lineFor(d.mood, d.team + ':' + d.n, hasAudio, xmas()), talk = talkMs.get(d.n) || talkFor(rx.text) * 1000;
    if (hostNow() - d.at > faceLength(talk) + 1500) return '';
    const t = myTeam(), who = d.team >= 0 && d.team !== t?.id ? s.teams[d.team]?.name || '' : '';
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
    top.show(joined && s ? s as any : null, !tv && joined); sounds(); map = top.on ? '' : LITTLE;
    const v = withSwitch(withEnd(screen())), dc = s && s.phase.k !== 'lobby' && joined ? dadCard() : '';
    if (joined && s) v.body += speakerFoot(top);
    const k = v.key + '|' + (dc ? s!.dad!.n : '') + (top.on ? 'b' + top.speaker : '');
    if (!force && k === lastKey) { tick(); return; }
    if (!force && pressing()) { tick(); return; }
    if (!force && document.activeElement?.tagName === 'INPUT' && app.contains(document.activeElement)) { tick(); return; }
    lastKey = k;
    app.innerHTML = v.body.replace('<!--DAD-->', dc);
    top.acting(app, OLD_ACTS);
    document.getElementById('mapwrap')?.appendChild(mini);
    document.getElementById('facewrap')?.appendChild(face);
    tick();
  }
  function tick() {
    for (const el of app.querySelectorAll<HTMLElement>('[data-until]')) {
      const left = Math.max(0, Math.ceil((+el.dataset.until! - hostNow()) / 1000));
      el.textContent = el.dataset.fmt!.replace('{s}', String(left)); el.classList.toggle('low', left <= 3);
    }
    const tc = document.getElementById('tapcount'); if (tc) tc.textContent = String(taps);
  }
  setInterval(() => render(), 250);
  // tap race: send the running count a few times a second
  setInterval(() => { if (s?.phase.k === 'mini' && s.phase.step === 'play' && s.phase.game === 'tap' && (taps !== tapSent || Date.now() - tapAt > 1000)) { tapSent = taps; tapAt = Date.now(); send({ t: 'act', x: { a: 'tap', n: taps } }); } }, 200);
  const loop = () => {
    requestAnimationFrame(loop);
    if (!s) return;
    if (mini.isConnected) drawMap();
    if (face.isConnected && s.dad) {
      const d = s.dad, rx = lineFor(d.mood, d.team + ':' + d.n, hasAudio, xmas()), talk = talkMs.get(d.n) || talkFor(rx.text) * 1000;
      const f = faceAt(hostNow() - d.at, talk), g = face.getContext('2d')!;
      g.clearRect(0, 0, face.width, face.height);
      if (rx.face) drawFace(g, faceImg(rx.face), 0, 0, face.width, face.height, f.size, f.res, f.talking ? Math.sin(performance.now() / 90) * 0.05 : 0);
    }
  };
  requestAnimationFrame(loop);

  /** this team's own cities, ringed on a map. names: the little map has none of its own */
  function rings(g: CanvasRenderingContext2D, names: boolean) {
    const t = myTeam(); if (!t) return;
    const next = target(t);
    for (const c of t.dests) {
      const sp = board.spaces[board.cities[c]], done = t.delivered.includes(c);
      g.strokeStyle = done ? '#7ee08a' : '#F2B441'; g.lineWidth = 10; g.beginPath(); g.arc(sp.x, sp.y, 38, 0, 7); g.stroke();
      if (!names) continue;
      g.font = '700 52px Fredoka, Nunito, sans-serif'; g.textAlign = 'center'; g.lineWidth = 10; g.strokeStyle = '#0E1A33';
      const label = (done ? '✓ ' : '') + sp.name; g.strokeText(label, sp.x, sp.y - 52); g.fillStyle = done ? '#7ee08a' : '#fff'; g.fillText(label, sp.x, sp.y - 52);
    }
    if (next === board.pole) { const sp = board.spaces[next]; g.strokeStyle = '#F2B441'; g.lineWidth = 10; g.beginPath(); g.arc(sp.x, sp.y, 44, 0, 7); g.stroke(); }
  }
  /** a little copy of the world map: your cities ringed in gold, everyone's sleighs as dots */
  function drawMap() {
    const dpr = Math.min(2, devicePixelRatio || 1), cw = mini.clientWidth || 340, ch = Math.round(cw * H / W);
    if (mini.width !== Math.round(cw * dpr)) { mini.width = Math.round(cw * dpr); mini.height = Math.round(ch * dpr); }
    const g = mini.getContext('2d')!, k = mini.width / W, t = myTeam();
    g.setTransform(k, 0, 0, k, 0, 0);
    g.fillStyle = s!.theme === 'xmas' ? '#0E1A33' : '#10324f'; g.fillRect(0, 0, W, H);
    g.fillStyle = s!.theme === 'xmas' ? '#2a4070' : '#2e5a4a';
    for (const poly of board.continents) { g.beginPath(); poly.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.closePath(); g.fill(); }
    g.strokeStyle = 'rgba(242,180,65,.55)'; g.lineWidth = 6; g.setLineDash([4, 16]);
    for (const a of board.spaces) for (const b of board.adj[a.id]) if (b > a.id && !wraps(board, a.id, b)) { g.beginPath(); g.moveTo(a.x, a.y); g.lineTo(board.spaces[b].x, board.spaces[b].y); g.stroke(); }
    g.setLineDash([]);
    for (const sp of board.spaces) if (sp.kind === 'city' || sp.kind === 'pole') { g.fillStyle = '#ffd98a'; g.beginPath(); g.arc(sp.x, sp.y, sp.kind === 'pole' ? 22 : 14, 0, 7); g.fill(); }
    rings(g, true);
    for (const id of s!.order) {
      const tt = s!.teams[id], sp = board.spaces[tt.pos];
      g.fillStyle = tt.color; g.strokeStyle = '#fff'; g.lineWidth = id === t?.id ? 10 : 4;
      g.beginPath(); g.arc(sp.x + (id % 3 - 1) * 14, sp.y + (Math.floor(id / 3) - 1) * 14, id === t?.id ? 28 : 20, 0, 7); g.fill(); g.stroke();
    }
  }

  const W_ = () => WORDS[s!.theme];
  function bar(p: Player) {
    const t = myTeam();
    if (!t) return `<div class="rbar"><b>${esc(p.name)}</b></div>`;
    const ps = playersOf(s!, t.id);
    return `<div class="rbar" style="--c:${t.color}"><i class="rdot"></i><b>${esc(t.name)}</b><span>${ps.length > 1 ? ps.map(x => esc(x.name)).join(', ') : esc(p.name)}</span><em>${s!.phase.k === 'lobby' ? '' : `${t.delivered.length}/${t.dests.length}`}</em></div>`;
  }
  function cities(t: Team) {
    if (!t.dests.length) return '';
    const left = t.dests.filter(d => !t.delivered.includes(d)), next = target(t), w = W_();
    const nextName = next === board.pole ? w.home : board.spaces[next].name;
    return `<div class="card cities"><label class="fld">Your secret destinations</label><div class="clist">${t.dests.map(c => `<span class="${t.delivered.includes(c) ? 'done' : ''}">${t.delivered.includes(c) ? '✓' : (xmas() ? '🎁' : '📦')} ${esc(cityName(c))}</span>`).join('')}</div>
      <p class="hint">${left.length ? `Head for <b>${esc(nextName!)}</b>: ${dist(t.pos, next)} spaces. ${remaining(t)} to finish.` : `All delivered! Fly home to ${w.home}: ${dist(t.pos, board.pole)} spaces.`}</p></div>`;
  }
  function hand(t: Team, live: boolean) {
    const ai = `<div class="ailine"><b>${t.companion}</b> ${'◆'.repeat(t.charges)}${'◇'.repeat(Math.max(0, 5 - t.charges))} <span>trust ${t.reliance}%</span>${t.shield ? ' · 🛡️' : ''}${t.bonusNext ? ` · 🌬️ +${t.bonusNext} next roll` : ''}</div>`;
    if (!t.gifts.length) return ai + `<p class="hint center">No gift cards yet. Land on a ${xmas() ? 'present' : 'gift'} space, or win a challenge.</p>`;
    return ai + `<div class="hand">${t.gifts.map(g => { const d = GIFTS.find(x => x.id === g)!; return `<div class="jk ${live ? 'live' : ''}"><i>${d.icon}</i><b>${esc(giftTitle(g, s!.theme))}</b></div>`; }).join('')}</div><p class="hint center">${t.gifts.length} of ${MAX_GIFTS} gift cards</p>`;
  }
  const LITTLE = '<div id="mapwrap" class="mapwrap"></div>'; let map = LITTLE;
  const whose = (t: Team, text: string) => `<p class="whose" style="--c:${t.color}">${text}</p>`;
  function goLine(t: Team) {
    const c = captain(s!, t.id), many = playersOf(s!, t.id).length > 1;
    if (!many || !c) return '';
    return c.rid === rid ? `<p class="sub">Your go to press, ${esc(c.name)}. Your team can help.</p>` : `<p class="sub">${esc(c.name)}'s go to press, but anyone on the team can.</p>`;
  }

  function screen(): { key: string; body: string } {
    if (joined && !s && door) return { key: 'door' + JSON.stringify(door), body: doorHtml(door) };
    if (!joined || !s) {
      const needCode = !host && (!codeFromUrl || !!error);
      const busy = (!!client && !error) || wantJoin;
      return {
        key: 'join' + error + joined + (needCode ? code : '') + busy + (host ? host.netError : ''),
        body: `<div class="title"><h1 class="rtitle">The Long Race</h1><p>${host ? 'Host a race on this phone' : 'A race around the world · teams of 1 to 4'}</p></div>
        <div class="card">
          ${needCode ? `<label class="fld">Room code: tap the letters on the TV or the host's phone</label>
            <div class="codebox">${Array.from({ length: CODE_LEN }, (_, i) => `<i class="${i === code.length ? 'cur' : ''}">${code[i] || ''}</i>`).join('')}</div>
            <div class="letters">${CODE_ALPHABET.split('').map(ch => `<button class="lt" data-a="letter" data-l="${ch}">${ch}</button>`).join('')}<button class="lt del" data-a="del">⌫</button></div>` : ''}
          <label class="fld" for="name" style="margin-top:12px">Your name</label>
          <input id="name" class="inp" maxlength="16" autocomplete="off" value="${esc(name)}" placeholder="e.g. Grandma">
        </div>
        ${error ? `<p class="err">${esc(error)}</p>` : ''}
        ${host && host.netError && !host.code ? `<p class="err">${esc(host.netError)}</p>` : ''}
        <button class="big" data-a="join" ${busy ? 'disabled' : ''}>${busy ? (host ? 'Setting up…' : 'Joining…') : host ? 'Set up the race' : 'Join the race'}</button>
        <p class="foot keep">${host ? 'This phone runs the race, so keep it on and on this page. A TV is optional.' : 'Keep this page open. Your phone is your controller. The map is on the TV, or on here if there is no TV.'}</p>`,
      };
    }
    const p = me();
    if (!p) return { key: 'wait', body: `<div class="watch"><p>Saying hello…</p></div>` };
    const t = myTeam(), ph = s.phase, w = W_();
    if (!t) return { key: 'noteam', body: `<div class="watch"><p>Finding you a team…</p></div>` };
    const mine = 'team' in ph && ph.team === t.id, act = 'team' in ph && ph.team >= 0 ? s.teams[ph.team] : null;
    if (ph.k !== 'roll') picking = '';
    switch (ph.k) {
      case 'lobby': return {
        key: 'lobby' + p.team + humans(s).map(x => x.team + x.name).join() + s.teams.map(x => +x.bot).join() + JSON.stringify(s.settings) + (host ? hostKey() : ''),
        body: bar(p) + (host ? hostPanel() + '<button class="big" data-a="start">Start the race<small>Everyone in? Off we go!</small></button>' : '') + `
          <div class="card"><label class="fld">Your team · tap another to swap (up to ${MAX_TEAM} a team)</label><div class="teams">${s.teams.map(x => {
            const ps = playersOf(s!, x.id), full = ps.length >= MAX_TEAM && x.id !== t.id;
            return `<button class="tm ${x.id === t.id ? 'on' : ''}" style="--c:${x.color}" data-a="team" data-v="${x.id}" ${x.bot || full ? 'disabled' : ''}><b>${esc(x.name)}</b><small>${x.bot ? 'computer' : ps.length ? ps.map(y => esc(y.name)).join(', ') : 'free'}</small></button>`;
          }).join('')}</div><p class="hint">Play on your own team, or join someone else's: a team shares one ${w.craft}, takes turns pressing, and everyone answers the questions.</p></div>${host ? '' : '<p class="foot"><button data-a="rename">Change name</button></p>'}
          <div class="card rules"><b>How it works</b>
          <p>Each team gets secret destination cities. Fly to them all in any order, then home to ${w.home}. First home wins. If the clock runs out, the team closest to finishing wins.</p>
          <p>Roll on your phone. At a fork, pick a way: your AI companion (${t.companion}) suggests one. It can also reroll or add 2, but lean on it too much and it may go its own way!</p>
          <p>Spaces: 🎴 gift cards, ⭐ event cards, ⛈️ storms (push your luck), 🌈 auroras (shortcuts), ❓ team questions (+2 spaces), 🔋 AI charge. Every two rounds everyone plays a quick challenge.</p></div>
          ${host ? '' : '<p class="hint center">Waiting for the host to start the race…</p>'}${menuLink()}<p class="foot">${humans(s).length} of ${MAX_PLAYERS} players. ${host ? 'Only you can start.' : 'The host starts the race.'}</p>`,
      };
      case 'intro': return { key: 'intro', body: bar(p) + `<div class="prompt huge">Ready for take-off!</div><p class="sub lg">Here are your team's secret cities. Don't tell the others!</p>${cities(t)}<!--DAD-->${map}` };
      case 'roll': {
        if (!mine) return { key: 'roll-' + act!.id + t.gifts.join(), body: bar(p) + whose(act!, `${esc(act!.name)}'s turn`) + `<!--DAD-->${map}${cities(t)}${hand(t, false)}` };
        const k2 = 'roll' + ph.until;
        if (sent === k2) return { key: 'sent' + k2, body: bar(p) + `<div class="prompt huge">🎲</div>${map}` };
        if (picking === 'pick') return { key: 'pick' + k2, body: bar(p) + `<div class="prompt">🎯 Choose your number</div>
          <div class="pickn">${[1, 2, 3, 4, 5, 6].map(n => `<button data-a="picked" data-n="${n}">${n}</button>`).join('')}</div>
          <button class="big alt toggle" data-a="pcancel">Back</button>${map}` };
        return { key: 'myroll' + k2 + t.gifts.join(), body: bar(p) + `<div class="prompt huge">Your turn!</div>${goLine(t)}
          <button class="big rollbtn" data-a="roll">🎲 Roll</button>
          ${t.gifts.length ? `<div class="jplay">${[...new Set(t.gifts)].map(g => { const d = GIFTS.find(x => x.id === g)!; return `<button class="big alt" data-a="gift" data-g="${g}">${d.icon} ${esc(giftTitle(g, s!.theme))}<small>${d.text}</small></button>`; }).join('')}</div>` : ''}
          <p class="sub"><span data-until="${ph.until}" data-fmt="{s}s, then it rolls for you"></span></p>${cities(t)}${map}${hand(t, true)}` };
      }
      case 'dice': {
        const spinning = hostNow() < ph.until, what = `${ph.chosen ? 'chose' : 'rolled'} <b>${ph.dice.join(' + ')}</b>${ph.total !== ph.dice.reduce((a, b) => a + b, 0) ? `: move <b>${ph.total}</b>` : ''}${ph.note && !ph.chosen ? ` <small>(${esc(ph.note)})</small>` : ''}`;
        if (!mine) return { key: 'dice-o' + spinning + ph.total, body: bar(p) + whose(act!, spinning ? `${esc(act!.name)} are rolling…` : `${esc(act!.name)} ${what}`) + `<!--DAD-->${map}${hand(t, false)}` };
        if (spinning) return { key: 'spin' + ph.until, body: bar(p) + `<div class="prompt huge">🎲 …</div>${map}` };
        if (!ph.canPower) return { key: 'dice-m' + ph.total + ph.note, body: bar(p) + `<div class="prompt huge"><span class="die">${ph.total}</span></div><p class="sub lg">You ${what}</p>${map}` };
        return { key: 'power' + ph.total + ph.decideUntil, body: bar(p) + `<div class="prompt huge"><span class="die">${ph.total}</span></div><p class="sub lg">You ${what}</p>
          <button class="big" data-a="go">Go ${ph.total}</button>
          <p class="sub">Or use one of ${t.companion}'s ${t.charges} power${t.charges === 1 ? '' : 's'}:</p>
          <div class="row2"><button class="big alt" data-a="reroll">🔁 Reroll<small>Take a new roll</small></button><button class="big alt" data-a="boost">⚡ +2<small>Move ${ph.total + 2}</small></button></div>
          <p class="hint center">Every power used makes your team trust ${t.companion} more, and the more you trust it, the likelier it is to go its own way.</p>
          <p class="sub"><span data-until="${ph.decideUntil}" data-fmt="{s}s, then you go ${ph.total}"></span></p>${map}` };
      }
      case 'choose': {
        if (!mine) return { key: 'choose-o' + ph.until, body: bar(p) + whose(act!, `${esc(act!.name)} are picking a way`) + `<!--DAD-->${map}${cities(t)}` };
        return { key: 'choose' + ph.until, body: bar(p) + `<div class="prompt">Which way? ${ph.steps} space${ph.steps === 1 ? '' : 's'} to go</div>${goLine(t)}
          <div class="opts">${ph.options.map((o, i) => `<button class="opt" data-a="way" data-n="${o.to}"><i>${'ABC'[i] || i + 1}</i>${esc(o.label === 'HOME' ? w.homeShort : o.label)}<span class="tag">${o.advised ? `★ ${t.companion}'s pick` : o.closer > 0 ? 'closer' : o.closer < 0 ? 'further away' : ''}</span></button>`).join('')}</div>
          <p class="sub"><span data-until="${ph.until}" data-fmt="{s}s, then you take ${t.companion}'s pick"></span></p>${map}${cities(t)}` };
      }
      case 'moving': return { key: 'move' + ph.start + (mine ? 'm' : ''), body: bar(p) + whose(act!, mine ? `Flying! ${ph.path.length - 1} space${ph.path.length === 2 ? '' : 's'}` : `${esc(act!.name)} are flying`) + `<!--DAD-->${map}${mine ? cities(t) : ''}` };
      case 'card': {
        const c = eventCard(ph.card, s.theme);
        return { key: 'card' + ph.until, body: bar(p) + whose(act!, mine ? 'You drew a card' : `${esc(act!.name)} drew a card`) + `<div class="note ${c.good ? 'good' : 'bad'}"><i>${c.icon}</i><p>${esc(c.title)}</p><small>${esc(c.text)}</small>${ph.blocked ? '<p class="sub">🛡️ Blocked by the shield!</p>' : ''}</div><!--DAD-->${map}` };
      }
      case 'banner': return { key: 'ban' + ph.until, body: bar(p) + `<div class="note"><i>${ph.icon}</i><p>${esc(ph.text)}</p></div><!--DAD-->${map}${hand(t, false)}` };
      case 'storm': {
        const odds = Math.round(stormOdds(ph.pushes) * 100), landed = hostNow() > ph.until - 500;
        const result = ph.rolling ? (ph.crashed && landed ? '💥 Crash! Blown back 2' : ph.saved && landed ? '🛡️ Crash... but your shield saved you!' : landed ? `+${ph.die}!` : '🎲 …') : '';
        if (!mine) return { key: 'storm-o' + ph.pushes + ph.rolling + landed, body: bar(p) + whose(act!, `⛈️ ${esc(act!.name)} are in a storm`) + `<p class="sub lg">${result || `Extra spaces so far: ${ph.banked}`}</p><!--DAD-->${map}` };
        if (ph.rolling) return { key: 'storm-r' + ph.pushes + landed, body: bar(p) + `<div class="prompt huge">⛈️</div><p class="sub lg">${result}</p>${map}` };
        return { key: 'storm' + ph.pushes + ph.until, body: bar(p) + `<div class="prompt huge">⛈️ Storm!</div>${goLine(t)}
          <p class="sub lg">Extra spaces so far: <b>${ph.banked}</b></p>
          <div class="row2"><button class="big" data-a="push">Push on<small>${odds}% safe</small></button><button class="big alt" data-a="stop">${ph.banked ? `Land<small>Fly ${ph.banked} more</small>` : 'Land<small>Stay here</small>'}</button></div>
          <p class="hint center">Each push rolls the die for more spaces, but the storm gets worse every time. Crash and you lose it all and get blown back.${t.shield ? ' Your shield will save one crash.' : ''}</p>
          <p class="sub"><span data-until="${ph.until}" data-fmt="{s}s, then you land"></span></p>${map}` };
      }
      case 'question': {
        const q = wording(s!, ph.q), reveal = ph.step === 'reveal';
        if (reveal) {
          const mineRight = ph.answers[rid] === q.ok;
          return { key: 'qrev' + ph.n, body: bar(p) + whose(act!, mine ? (ph.ok ? '✅ Right! 2 more spaces' : '❌ Not this time') : `${esc(act!.name)} ${ph.ok ? 'got it right' : "didn't get it"}`) + `<p class="sub lg">The answer: <b>${esc(q.a[q.ok])}</b></p>${mine && rid in ph.answers ? `<p class="sub">You said ${esc(q.a[ph.answers[rid]])} ${mineRight ? '✅' : '❌'}</p>` : ''}<!--DAD-->${map}` };
        }
        if (!mine) return { key: 'q-o' + ph.n, body: bar(p) + whose(act!, `❓ ${esc(act!.name)} are answering`) + `<div class="q">${esc(q.q)}</div><p class="hint center">Only their team answers this one. Your turn will come!</p>${map}` };
        if (rid in ph.answers) return { key: 'q-done' + ph.n, body: bar(p) + `<div class="locked">✓ Locked in</div><p class="sub lg">Right if at least half your team gets it.</p><p class="sub"><span data-until="${ph.until}" data-fmt="{s}s left"></span></p>${map}` };
        return { key: 'q' + ph.n, body: bar(p) + `<p class="sub">Team question: right for 2 more spaces · <span data-until="${ph.until}" data-fmt="{s}s"></span></p><div class="q">${esc(q.q)}</div>
          <div class="opts">${q.a.map((a, i) => `<button class="opt" data-a="ans" data-n="${i}"><i>${'ABCD'[i]}</i>${esc(a)}</button>`).join('')}</div>` };
      }
      case 'mini': {
        if (ph.step === 'intro') { taps = 0; tapSent = 0; tapKey = ''; return { key: 'mini-i' + ph.n, body: bar(p) + `<div class="prompt huge">${ph.game === 'tap' ? 'Tap Race!' : w.quiz + '!'}</div><p class="sub lg">${ph.game === 'tap' ? 'Tap the big button as fast as you can.' : 'Three questions. Everyone answers.'}</p><p class="sub">Your team scores its average. Winners get +3 on their next roll.</p><p class="sub"><span data-until="${ph.until}" data-fmt="Starts in {s}"></span></p><!--DAD-->` }; }
        if (ph.game === 'tap') {
          if (ph.step !== 'play') return { key: 'tap-done' + ph.n, body: bar(p) + `<div class="prompt huge">${taps} taps!</div>` };
          if (tapKey !== 'tap' + ph.n) { tapKey = 'tap' + ph.n; }
          return { key: 'tap' + ph.n, body: bar(p) + `<p class="sub"><span data-until="${ph.until}" data-fmt="{s}s"></span></p><button class="tapbtn" data-a="tap">TAP!<b id="tapcount">${taps}</b></button>` };
        }
        const q = wording(s!, ph.q[ph.qi]);
        if (ph.step === 'reveal') { const got = ph.answers[rid]; return { key: 'mq-r' + ph.n + ph.qi, body: bar(p) + `<div class="prompt huge">${got === undefined ? '⏰ No answer' : got === q.ok ? '✅ Right!' : '❌ Not this time'}</div><p class="sub lg">The answer: <b>${esc(q.a[q.ok])}</b></p>` }; }
        if (rid in ph.answers) return { key: 'mq-d' + ph.n + ph.qi, body: bar(p) + `<div class="locked">✓ Locked in</div><p class="sub"><span data-until="${ph.until}" data-fmt="{s}s left"></span></p>` };
        return { key: 'mq' + ph.n + ph.qi, body: bar(p) + `<p class="sub">Question ${ph.qi + 1} of ${ph.q.length} · <span data-until="${ph.until}" data-fmt="{s}s"></span></p><div class="q">${esc(q.q)}</div>
          <div class="opts">${q.a.map((a, i) => `<button class="opt" data-a="mq" data-n="${i}"><i>${'ABCD'[i]}</i>${esc(a)}</button>`).join('')}</div>` };
      }
      case 'miniResult': {
        const won = ph.first.includes(t.id), second = ph.second.includes(t.id);
        return { key: 'mr' + ph.until, body: bar(p) + `<div class="prompt huge">${won ? '🏆 Your team won!' : second ? '🥈 Second!' : 'Challenge over'}</div><p class="sub lg">${won ? '+3 on your next roll' : second ? 'You get a gift card' : `Your team scored ${ph.scores[t.id]}`}</p><!--DAD-->${map}` };
      }
      case 'over': {
        const won = ph.winner === t.id, place = standings(s).indexOf(t.id) + 1;
        return { key: 'over' + ph.winner, body: bar(p) + `<div class="prompt huge">${won ? '🏆 You won!' : `${esc(s.teams[ph.winner].name)} won`}</div>
          ${won ? (ph.byTime ? '<p class="sub lg">Closest to finishing when time ran out</p>' : '') : `<p class="sub lg">Your team came ${ordinal(place)}: ${t.delivered.length} of ${t.dests.length} ${w.parcels}, ${remaining(t)} spaces to go</p>`}
          <p class="sub">${t.right} questions right · ${t.wins} challenges won · ${t.crashes} storm crashes</p><!--DAD-->${map}
          ${host ? '<button class="big" data-a="again">Play again</button>' : '<p class="hint center">The host picks what happens next.</p>'}${menuLink()}` };
      }
    }
  }
  let ending = false;
  function withEnd(v: { key: string; body: string }) {
    if (!host || !s || !joined || s.phase.k === 'lobby' || s.phase.k === 'over') { ending = false; return v; }
    if (ending) return { key: 'ending', body: `<div class="card center"><p class="prompt">End this race?</p><p class="sub">Everyone goes back to the lobby, and this race can't be picked up again.</p>
      <div class="row2"><button class="big alt" data-a="endno">Keep playing</button><button class="big" data-a="endyes">Yes, end it</button></div></div>` };
    return { key: v.key, body: v.body + '<p class="foot"><button data-a="end">End game</button></p>' };
  }
  function menuLink() { const r = new URLSearchParams(location.search).get('relay'); return `<a class="big alt othergame" href="../${r ? '?relay=' + encodeURIComponent(r) : ''}">Main menu<small>All the games</small></a>`; }

  function hostKey() { const h = host!; return JSON.stringify(h.s.settings) + h.s.teams.map(x => +x.bot + ':' + x.skill).join() + Object.values(h.s.players).map(x => x.rid + x.name).join(',') + kickAsk + h.code; }
  function hostPanel() {
    const h = host!, st = h.s.settings, bots = h.s.teams.filter(x => x.bot), people = Object.values(h.s.players).filter(x => x.rid !== rid);
    const u = new URL(location.href); u.search = ''; u.searchParams.set('join', h.code);
    const rq = new URLSearchParams(location.search).get('relay'); if (rq) u.searchParams.set('relay', rq);
    let qr = '';
    try { const q = qrcode(0, 'M'); q.addData(u.toString()); q.make(); qr = q.createDataURL(6, 2); } catch { /* */ }
    const seg = (k: string, opts: { name: string; small?: string; v: number | boolean | string }[], cur: number | boolean | string) =>
      `<div class="seg">${opts.map(o => `<button class="${o.v === cur ? 'on' : ''}" data-a="hset" data-k="${k}" data-v="${o.v}">${o.name}${o.small ? `<small>${o.small}</small>` : ''}</button>`).join('')}</div>`;
    return `<div class="card hostcard"><label class="fld">You're hosting. Others scan this or type the code.</label>
      <div class="hostjoin">${qr ? `<img src="${qr}" alt="QR code to join">` : ''}<div class="hcode">${esc(h.code)}</div></div>
      <label class="fld">Length</label>${seg('length', LENGTHS.map((l, i) => ({ name: l.name, small: `~${l.mins} min`, v: i })), st.length)}
      <label class="fld">Questions</label>${seg('level', LEVELS.map((l, i) => ({ name: l, v: i })), st.level)}${seg('time', TIMES.map((t, i) => ({ name: t.name, small: t.s + 's', v: i })), st.time)}
      <label class="fld">Question pack</label>${seg('pack', PACKS.map(p => ({ name: p.name, v: p.v })), packOf(st.pack))}
      <label class="fld">Theme</label>${seg('theme', THEME_CHOICES.map(t => ({ name: t.name, v: t.v })), st.theme)}
      <label class="fld">Challenges every 2 rounds</label>${seg('minis', [{ name: 'On', v: true }, { name: 'Off', v: false }], st.minis)}
      <label class="fld">Dad's head and commentary</label>${seg('dad', [{ name: 'On', v: true }, { name: 'Off', v: false }], st.dad !== false)}
      <label class="fld">Computer teams</label>
      <div class="seg"><button data-a="h-nobot" ${bots.length ? '' : 'disabled'}>− Remove</button><span class="cnt">${bots.length}</span><button data-a="h-bot" ${bots.length < 8 ? '' : 'disabled'}>+ Add</button></div>
      ${bots.length ? `<p class="hint">Tap a computer team to change how good it is at questions.</p><div class="seg wrap">${bots.map(b => `<button data-a="h-botskill" data-v="${b.id}">${esc(botName(b))}<small>${SKILLS[b.skill].name}</small></button>`).join('')}</div>` : ''}
      ${people.length ? `<label class="fld">Remove a player</label><div class="seg wrap kick">${kickHtml(people, kickAsk, '', 'h-')}</div>` : ''}
      <p class="hint">Keep this phone on and on this page. A TV is optional: open the game on it and choose "Show a phone's race here".</p></div>`;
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
      case 'hset': { const k = b.dataset.k!, v = b.dataset.v!; host?.act('set', k as any, k === 'theme' || k === 'pack' ? v : k === 'minis' || k === 'dad' ? v === 'true' : +v); return; }
      case 'h-bot': host?.act('bot'); return;
      case 'h-nobot': host?.act('nobot'); return;
      case 'h-botskill': host?.act('botskill', +b.dataset.v!); return;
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
      case 'team': send({ t: 'team', team: +b.dataset.v! }); break;
      // only the host (or the TV) starts the race or plays again
      case 'start': host?.act('start'); return;
      case 'again': host?.act('again'); return;
      case 'roll': if (s) sent = 'roll' + (s.phase as any).until; sfx('tap'); doAct({ a: 'roll' }); render(true); return;
      case 'gift': {
        const g = b.dataset.g as GiftId;
        if (g === 'pick') { picking = 'pick'; render(true); return; }
        sfx('joker'); doAct({ a: 'gift', id: g }); if (g === 'double' || g === 'star') { sent = 'roll' + (s!.phase as any).until; render(true); return; } break;
      }
      case 'picked': if (s) sent = 'roll' + (s.phase as any).until; picking = ''; sfx('joker'); doAct({ a: 'gift', id: 'pick', n }); render(true); return;
      case 'pcancel': picking = ''; render(true); return;
      case 'go': sfx('tap'); doAct({ a: 'go' }); break;
      case 'reroll': sfx('joker'); doAct({ a: 'power', p: 'reroll' }); break;
      case 'boost': sfx('joker'); doAct({ a: 'power', p: 'boost' }); break;
      case 'way': sfx('tap'); doAct({ a: 'pick', to: n }); break;
      case 'push': sfx('roll'); doAct({ a: 'push' }); break;
      case 'stop': sfx('tap'); doAct({ a: 'stop' }); break;
      case 'ans': if (s && s.phase.k === 'question') { sfx('tap'); doAct({ a: 'answer', i: n, n: s.phase.n }); } break;
      case 'mq': if (s && s.phase.k === 'mini') { sfx('tap'); doAct({ a: 'quiz', i: n, qi: s.phase.qi }); } break;
      case 'tap': return; // counted on pointerdown, below
      default: return;
    }
    b.disabled = true;
  });
  // fast taps: count on pointerdown too, so quick tappers aren't held back by click delays
  app.addEventListener('pointerdown', e => { const b = (e.target as HTMLElement).closest('[data-a=tap]'); if (b) { e.preventDefault(); taps++; tick(); try { navigator.vibrate?.(8); } catch { /* */ } } }, { passive: false });
  app.addEventListener('keydown', e => { if (e.key === 'Enter' && (e.target as HTMLElement).tagName === 'INPUT') (app.querySelector('[data-a=join]') as HTMLButtonElement)?.click(); });

  if (host) { if (name && host.resumed) wantJoin = true; render(true); }
  else if (code.length === CODE_LEN && name) join(); else render(true);
}

function ordinal(n: number) { const s = ['th', 'st', 'nd', 'rd'], v = n % 100; return n + (s[(v - 20) % 10] || s[v] || s[0]); }
