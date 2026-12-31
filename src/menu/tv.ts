// The TV's top menu. On the right, every game as a picture tile, sized so that they all fit on the screen with no scrolling.
// On the left, the picked game's own picture, large, with its name and one line. Pressing OK makes this screen that game's TV.
import { GAME_LIST } from './list';
import { tvLocked, setTvLock, gameHref, siteRoot } from '../tvlock';
import { esc, face } from './face';
import { RelayClient, relayUrl } from '../net/relay';
import { homeRoom } from '../handoff';
import { menuMusic } from './music';
import { kidsOn, setKids } from '../kids';
import { redraw, tvSetting, tvSettings } from '../panel';

function rq(sep: string) { const r = new URLSearchParams(location.search).get('relay'); return r ? sep + 'relay=' + encodeURIComponent(r) : ''; }

const kidsWord = () => '🧒 Kids playing: ' + (kidsOn() ? 'On' : 'Off');

/** the picture out of focus. A blur in the page's style is worked out again and again over the whole screen, which a TV feels; this is worked out once, from a tiny copy */
function soften(el: HTMLElement, url: string) {
  const im = new Image(); im.onload = () => {
    let from: CanvasImageSource = im; for (const [w, h] of [[160, 90], [40, 23], [20, 12], [80, 45], [320, 180]]) { const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d')!; g.imageSmoothingQuality = 'high'; g.drawImage(from, 0, 0, w, h); from = c; }
    el.appendChild(from as HTMLCanvasElement);
  }; im.src = url;
}

export function tvMenu() {
  history.replaceState(null, '', '?menu' + rq('&'));
  document.body.className = 'hub';
  menuMusic();
  let at = 0;
  const $ = (s: string) => document.querySelector(s) as HTMLElement;
  // three tiles across, and one more for each time that would need over six rows; the rows share the screen's height
  let cols = 3; while (GAME_LIST.length > cols * 6) cols++;
  const rows = Math.max(4, Math.ceil(GAME_LIST.length / cols));
  const fit = () => {
    const u = Math.min(innerWidth, innerHeight * 1.9) / 100, st = document.body.style;
    st.setProperty('--u', u + 'px'); st.setProperty('--tw', 100 / cols + '%'); st.setProperty('--th', Math.floor((innerHeight - 3.2 * u) / rows) + 'px');
  };
  if (cols > 3) document.body.classList.add('many');
  fit(); addEventListener('resize', fit);
  const show = (i: number, first = false) => {
    const g = GAME_LIST[i]; if (!g || (i === at && !first)) return; at = i;
    $('.hubname').innerHTML = `<h2>${esc(g.name)}</h2><p>${esc(g.sub)}</p>`;
    $('.hubcount').textContent = `${i + 1} of ${GAME_LIST.length}`;
    for (const s of ['.hubback', '.hubpic']) {
      const el = $(s), pic = document.createElement('i'), url = s === '.hubpic' ? g.big || g.pic : g.pic;
      if (url && s === '.hubback') soften(pic, siteRoot() + url); else if (url) pic.style.backgroundImage = `url('${siteRoot() + url}')`; else pic.textContent = g.icon;
      el.appendChild(pic); while (el.children.length > 2) el.removeChild(el.firstChild!); // the last picture stays underneath while this one fades in
    }
  };
  const draw = (focus: string) => {
    document.body.innerHTML = `<div class="hubback"></div><div class="hubpic"></div><div class="hubwrap">
      <div class="hubleft"><h1>Christmas Games</h1><div class="hubname"></div><p class="hubsub">Pick a game. Everyone plays on their phones. <span class="hubcount"></span></p>
        <p class="hubsub hubhere">${esc(here)}</p><div class="hubfoot"><button id="c-set" data-a="settings">⚙ Settings</button><button id="c-kids" aria-pressed="${kidsOn()}">${kidsWord()}</button><a href="?play${rq('&')}">Play on this device instead</a></div></div>
      <div class="tiles">${GAME_LIST.map((g, i) => `<a class="tile" href="${gameHref(g.dir, true)}" data-i="${i}">${face(g)}</a>`).join('')}</div></div><div id="hostui"></div>`;
    // up and down stay in the tiles (left goes to the buttons), and a short last row can be reached from any column
    $('.tiles').addEventListener('keydown', e => {
      const down = e.key === 'ArrowDown' || e.key === 'Down' || e.keyCode === 40, up = e.key === 'ArrowUp' || e.key === 'Up' || e.keyCode === 38; if (!down && !up) return;
      e.preventDefault();
      const n = GAME_LIST.length, i = Number((e.target as HTMLElement).getAttribute('data-i')), row = Math.floor(i / cols), to = up ? i - cols : row < Math.floor((n - 1) / cols) ? Math.min(n - 1, i + cols) : i;
      if (to >= 0 && to !== i) (document.querySelectorAll('.tile')[to] as HTMLElement).focus();
    });
    // Settings, over the menu
    const ui = document.getElementById('hostui')!, paint = () => redraw(ui, tvSettings({ acts: [
      { a: 'lock', text: tvLocked() ? 'Unlock this TV' : 'Lock as the TV', small: tvLocked() ? 'It opens games as the TV' : 'Always open games as the TV' },
      { a: 'watch', text: "Show a phone's game", small: 'With its room code' }] }));
    const close = () => { ui.innerHTML = ''; $('#c-set').focus(); };
    $('#c-set').onclick = paint;
    $('#c-kids').onclick = () => { setKids(!kidsOn()); const b = $('#c-kids'); b.textContent = kidsWord(); b.setAttribute('aria-pressed', String(kidsOn())); };
    ui.onclick = e => {
      const b = (e.target as HTMLElement).closest('button') as HTMLElement | null, a = b && b.dataset.a; if (!b || !a) return;
      if (a === 'panelno') { close(); return; }
      if (a === 'watch') { location.href = siteRoot() + '?watch' + rq('&'); return; }
      if (a === 'lock') setTvLock(!tvLocked()); else tvSetting(a, b.dataset.v || '');
      paint();
    };
    Array.from(document.querySelectorAll<HTMLElement>('.tile')).forEach((t, i) => {
      t.onfocus = () => show(i);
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
