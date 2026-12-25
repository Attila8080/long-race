// The TV's top menu. On the right, two columns of picture tiles that scroll with the remote, however many games there are.
// On the left, the picked game's own picture, large, with its name and one line. Pressing OK makes this screen that game's TV.
import { GAME_LIST } from './list';
import { tvLocked, setTvLock, gameHref, siteRoot } from '../tvlock';
import { esc, face } from './face';
import { RelayClient, relayUrl } from '../net/relay';
import { homeRoom } from '../handoff';
import { menuMusic, musicOn, setMusicOn } from './music';

function rq(sep: string) { const r = new URLSearchParams(location.search).get('relay'); return r ? sep + 'relay=' + encodeURIComponent(r) : ''; }

export function tvMenu() {
  history.replaceState(null, '', '?menu' + rq('&'));
  document.body.className = 'hub';
  menuMusic();
  let at = 0;
  const $ = (s: string) => document.querySelector(s) as HTMLElement;
  const fit = () => document.body.style.setProperty('--u', Math.min(innerWidth, innerHeight * 1.9) / 100 + 'px');
  fit(); addEventListener('resize', fit);
  const show = (i: number, first = false) => {
    const g = GAME_LIST[i]; if (!g || (i === at && !first)) return; at = i;
    $('.hubname').innerHTML = `<h2>${esc(g.name)}</h2><p>${esc(g.sub)}</p>`;
    $('.hubcount').textContent = `${i + 1} of ${GAME_LIST.length}`;
    for (const s of ['.hubback', '.hubpic']) {
      const el = $(s), pic = document.createElement('i'), url = s === '.hubpic' ? g.big || g.pic : g.pic;
      if (url) pic.style.backgroundImage = `url('${siteRoot() + url}')`; else pic.textContent = g.icon;
      el.appendChild(pic); while (el.children.length > 2) el.removeChild(el.firstChild!); // the last picture stays underneath while this one fades in
    }
  };
  // glide the list so the picked tile sits in the middle
  let aim = 0, gliding = false;
  const glide = () => { const box = $('.tiles'); if (!box) { gliding = false; return; } const d = aim - box.scrollTop; if (Math.abs(d) < 2) { box.scrollTop = aim; gliding = false; return; } const was = box.scrollTop; box.scrollTop = was + (Math.abs(d) < 8 ? d : d * 0.2); if (box.scrollTop === was) { gliding = false; return; } requestAnimationFrame(glide); };
  const centre = (t: HTMLElement) => { const box = $('.tiles'); aim = Math.max(0, Math.min(box.scrollHeight - box.clientHeight, t.offsetTop - (box.clientHeight - t.offsetHeight) / 2)); if (!gliding) { gliding = true; requestAnimationFrame(glide); } };
  const draw = (focus: string) => {
    const lock = tvLocked();
    document.body.innerHTML = `<div class="hubback"></div><div class="hubpic"></div><div class="hubwrap">
      <div class="hubleft"><h1>Christmas Games</h1><div class="hubname"></div><p class="hubsub">Pick a game. Everyone plays on their phones. <span class="hubcount"></span></p>
        <p class="hubsub hubhere">${esc(here)}</p><div class="hubfoot"><a href="${siteRoot()}?watch${rq('&')}">Show a phone's game here</a><button id="c-lock">${lock ? '🔒 Locked as the TV · Unlock' : 'Lock this screen as the TV'}</button><button id="c-music">${musicOn() ? 'Music on 🎵' : 'Music off'}</button><a href="?play${rq('&')}">Play on this device instead</a></div></div>
      <div class="tiles">${GAME_LIST.map((g, i) => `<a class="tile" href="${gameHref(g.dir, true)}" data-i="${i}">${face(g)}</a>`).join('')}</div></div>`;
    // up and down stay in the tiles (left goes to the buttons), and a short last row can be reached from either column
    $('.tiles').addEventListener('keydown', e => {
      const down = e.key === 'ArrowDown' || e.key === 'Down' || e.keyCode === 40, up = e.key === 'ArrowUp' || e.key === 'Up' || e.keyCode === 38; if (!down && !up) return;
      e.preventDefault();
      const n = GAME_LIST.length, i = Number((e.target as HTMLElement).getAttribute('data-i')), row = Math.floor(i / 2), to = up ? i - 2 : row < Math.floor((n - 1) / 2) ? Math.min(n - 1, i + 2) : i;
      if (to >= 0 && to !== i) (document.querySelectorAll('.tile')[to] as HTMLElement).focus({ preventScroll: true });
    });
    document.getElementById('c-lock')!.onclick = () => { setTvLock(!lock); draw('#c-lock'); };
    document.getElementById('c-music')!.onclick = () => { setMusicOn(!musicOn()); draw('#c-music'); };
    Array.from(document.querySelectorAll<HTMLElement>('.tile')).forEach((t, i) => {
      t.onfocus = () => { show(i); centre(t); };
      t.onmouseenter = () => show(i);
    });
    show(at, true);
    $(focus).focus();
  };
  draw('.tile');
  hold(() => { const el = document.querySelector('.hubhere') as HTMLElement | null; if (el) el.textContent = here; });
}

/** who is still in this TV's room, in words */
let here = '';
/** keep the room open while the next game is picked, so that the phones wait for it instead of being let go */
function hold(changed: () => void) {
  const h = homeRoom(), url = relayUrl(location.search); if (!h || !url) return;
  const who = new Map<number, string>(), c = new RelayClient(url); c.code = h.code;
  c.onEvent = e => {
    if (e.k === 'welcome') { who.clear(); for (const p of e.peers) if (p.id !== e.you) who.set(p.id, p.name); c.send({ t: 'menu' }); }
    else if (e.k === 'peer') { who.set(e.id, e.name); c.sendTo(e.id, { t: 'menu' }); }
    else if (e.k === 'gone') who.delete(e.id);
    else if (e.k === 'error') { who.clear(); c.close(); }
    else return;
    const n = Array.from(who.values()).filter((x, i, a) => x !== 'TV' && a.indexOf(x) === i), some = n.slice(0, 3);
    here = !n.length ? '' : (n.length > 3 ? some.join(', ') + ` and ${n.length - 3} more` : n.length > 1 ? some.slice(0, -1).join(', ') + ' and ' + some[some.length - 1] : some[0]) + (n.length > 1 ? ' are' : ' is') + ' still here, and will come along to the next game.';
    changed();
  };
  c.open({ create: true, name: 'TV', rid: h.rid });
}
