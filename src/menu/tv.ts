// The TV's top menu. First the groups (Arcade, Quiz and so on), then the picked group's games as picture tiles, always sized so that they all fit
// on the screen with no scrolling. On the left, a large picture of whatever is picked, with its name and one line. Pressing OK on a game makes this
// screen that game's TV. A group has its own address (?menu&group=quiz), so Back on the remote goes back to the groups.
import { GROUPS, gamesIn, howMany, withQ, type Group, type MenuGame } from './list';
import { tvLocked, setTvLock, gameHref, siteRoot } from '../tvlock';
import { badges, esc, face, groupFace } from './face';
import { RelayClient, relayUrl } from '../net/relay';
import { homeRoom } from '../handoff';
import { menuMusic } from './music';
import { kidsOn, setKids } from '../kids';
import { redraw, tvSetting, tvSettings } from '../panel';
import { isBack } from '../remote';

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
  const asked = () => { const id = new URLSearchParams(location.search).get('group'); return GROUPS.filter(g => g.id === id)[0] || null; };
  /** tiles start at once, for one person (?solo in src/party/main.ts) */
  let solo = new URLSearchParams(location.search).has('solo');
  const address = (g: Group | null) => '?menu' + (g ? '&group=' + g.id : '') + (g && solo ? '&solo' : '') + rq('&'), soloWord = () => '▶ Play solo: ' + (solo ? 'On' : 'Off');
  const open = (g: MenuGame) => gameHref(g.dir, true) + withQ(g, '&') + (solo && g.solo ? '&solo' : ''), say = () => (!group ? 'Pick a group. Everyone plays on their phones.' : solo && games.some(g => g.solo) ? 'Pick a game. It starts as soon as you join.' : 'Pick a game. Everyone plays on their phones.');
  let group = asked(), games: MenuGame[] = [], cols = 1;
  history.replaceState(history.state, '', address(group));
  document.body.className = 'hub';
  menuMusic();
  let at = 0;
  const $ = (s: string) => document.querySelector(s) as HTMLElement;
  // groups are one wide strip each. Games are two, three, four or more across; the rows share the screen's height, but no tile gets taller than its picture
  const fit = () => {
    const n = group ? games.length : GROUPS.length; cols = !group ? 1 : n <= 6 ? 2 : n <= 12 ? 3 : 4; while (n > cols * 6) cols++;
    const u = Math.min(innerWidth, innerHeight * 1.9) / 100, st = document.body.style, rows = Math.ceil(n / cols), wide = innerWidth * 0.63 / cols;
    st.setProperty('--u', u + 'px'); st.setProperty('--tw', 100 / cols + '%'); st.setProperty('--th', Math.floor(Math.min((innerHeight - 3.2 * u) / rows, group ? wide * 0.62 : innerHeight / 3)) + 'px');
    document.body.classList.toggle('few', cols < 3);
  };
  addEventListener('resize', fit);
  const show = (i: number, first = false) => {
    if (i === at && !first) return;
    const p = group ? null : GROUPS[i], g = p ? gamesIn(p.id).filter(x => x.dir === p.show[0] + '/' || x.id === p.show[0])[0] || gamesIn(p.id)[0] : games[i]; if (!g) return; at = i;
    $('.hubname').innerHTML = `<h2>${esc((p || g).name)}</h2><p>${esc((p || g).sub)}</p>`;
    $('.hubcount').textContent = p ? `${howMany()} games` : `${group!.name}, ${i + 1} of ${games.length}`;
    for (const s of ['.hubback', '.hubpic']) {
      const el = $(s), pic = document.createElement('i'), url = s === '.hubpic' ? g.big || g.pic : g.pic;
      if (url && s === '.hubback') soften(pic, siteRoot() + url); else if (url) pic.style.backgroundImage = `url('${siteRoot() + url}')`; else pic.textContent = g.icon;
      el.appendChild(pic); while (el.children.length > 2) el.removeChild(el.firstChild!); // the last picture stays underneath while this one fades in
    }
  };
  const draw = (focus: string) => {
    games = group ? gamesIn(group.id) : []; fit();
    document.body.innerHTML = `<div class="hubback"></div><div class="hubpic"></div><div class="hubwrap">
      <div class="hubleft"><h1>Christmas Games</h1><div class="hubname"></div><p class="hubsub"><span class="hubsay">${say()}</span> <span class="hubcount"></span></p>
        <p class="hubsub hubhere">${esc(here)}</p><div class="hubfoot"><button id="c-set" data-a="settings">⚙ Settings</button><button id="c-kids" aria-pressed="${kidsOn()}">${kidsWord()}</button><a href="?play${rq('&')}">Play on this device instead</a></div></div>
      <div class="tiles">${group ? games.map((g, i) => `<a class="tile" href="${open(g)}" data-i="${i}">${face(g)}${badges(g)}</a>`).join('')
        : GROUPS.map((g, i) => `<a class="tile strip" href="${address(g)}" data-i="${i}">${groupFace(g)}</a>`).join('')}</div></div><div id="hostui"></div>`;
    if (group) { $('.hubfoot').insertAdjacentHTML('afterbegin', '<button id="c-groups">‹ All groups</button>'); $('#c-groups').onclick = back;
      if (games.some(g => g.solo)) { $('#c-groups').insertAdjacentHTML('afterend', `<button id="c-solo" aria-pressed="${solo}">${soloWord()}</button>`); $('#c-solo').onclick = () => { solo = !solo; history.replaceState(history.state, '', address(group)); const b = $('#c-solo'); b.textContent = soloWord(); b.setAttribute('aria-pressed', String(solo)); $('.hubsay').textContent = say(); Array.from(document.querySelectorAll<HTMLElement>('.tile')).forEach((t, i) => t.setAttribute('href', open(games[i]))); }; } }
    else Array.from(document.querySelectorAll<HTMLElement>('.strip')).forEach((t, i) => { t.onclick = e => { e.preventDefault(); history.pushState({ hub: 1 }, '', address(GROUPS[i])); turn(); }; });
    // up and down stay in the tiles (left goes to the buttons), and a short last row can be reached from any column
    $('.tiles').addEventListener('keydown', e => {
      const down = e.key === 'ArrowDown' || e.key === 'Down' || e.keyCode === 40, up = e.key === 'ArrowUp' || e.key === 'Up' || e.keyCode === 38; if (!down && !up) return;
      e.preventDefault();
      const n = document.querySelectorAll('.tile').length, i = Number((e.target as HTMLElement).getAttribute('data-i')), row = Math.floor(i / cols), to = up ? i - cols : row < Math.floor((n - 1) / cols) ? Math.min(n - 1, i + cols) : i;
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
  // to a group's games, and back to the groups with the same one picked
  const turn = () => { const was = group; group = asked(); if (was === group) return; at = group || !was ? 0 : GROUPS.indexOf(was); draw(`.tile[data-i="${at}"]`); };
  const back = () => { if (history.state && history.state.hub) history.back(); else { history.replaceState(null, '', address(null)); turn(); } };
  addEventListener('popstate', turn);
  addEventListener('keydown', e => { if (group && isBack(e) && !document.querySelector('.pnl')) { e.preventDefault(); back(); } }, true);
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
