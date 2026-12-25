// The TV's top menu: a picture tile for every game, sized so that up to 24 fit on the screen at once. The tile the remote
// is on fills the background and has its one line written large at the top. Picking one makes this screen that game's TV.
import { GAME_LIST } from './list';
import { tvLocked, setTvLock, gameHref, siteRoot } from '../tvlock';
import { esc, face } from './face';

function rq(sep: string) { const r = new URLSearchParams(location.search).get('relay'); return r ? sep + 'relay=' + encodeURIComponent(r) : ''; }
/** how many tiles to a row: three rows at most up to 18 games */
export function columns(n: number) { return n <= 3 ? Math.max(1, n) : n <= 6 ? 3 : n <= 8 ? 4 : n <= 15 ? 5 : 6; }

export function tvMenu() {
  history.replaceState(null, '', '?menu' + rq('&'));
  document.body.className = 'hub';
  let at = 0;
  const fit = () => document.body.style.setProperty('--u', Math.min(innerWidth, innerHeight * 1.9) / 100 + 'px');
  fit(); addEventListener('resize', fit);
  const show = (i: number, first = false) => {
    const g = GAME_LIST[i]; if (!g || (i === at && !first)) return; at = i;
    document.querySelector('.hubsub')!.innerHTML = `<b>${esc(g.name)}</b>${esc(g.sub)}`;
    const back = document.querySelector('.hubback') as HTMLElement, pic = document.createElement('i');
    if (g.pic) pic.style.backgroundImage = `url('${siteRoot() + g.pic}')`;
    back.appendChild(pic); while (back.children.length > 2) back.removeChild(back.firstChild!); // the last picture stays underneath while this one fades in
  };
  const draw = (focus: string) => {
    const lock = tvLocked();
    document.body.innerHTML = `<div class="hubback"></div><div class="hubwrap"><h1>Christmas Games</h1><p class="hubsub"></p>
      <div class="tiles c${columns(GAME_LIST.length)}">${GAME_LIST.map((g, i) => `<a class="tile" href="${gameHref(g.dir, true)}" data-i="${i}">${face(g)}</a>`).join('')}</div>
      <div class="hubfoot"><a href="${siteRoot()}?watch${rq('&')}">Show a phone's game here</a><button id="c-lock">${lock ? '🔒 This screen is locked as the TV · Unlock' : 'Lock this screen as the TV'}</button><a href="?play${rq('&')}">Play on this device instead</a></div></div>`;
    document.getElementById('c-lock')!.onclick = () => { setTvLock(!lock); draw('#c-lock'); };
    Array.from(document.querySelectorAll<HTMLElement>('.tile')).forEach((t, i) => { t.onfocus = t.onmouseenter = () => show(i); });
    show(at, true);
    (document.querySelector(focus) as HTMLElement).focus();
  };
  draw('.tile');
}
