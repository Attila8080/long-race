// A phone opening the site: joining comes first; below it, the groups of games, to host one on this phone without a TV. A group opens as a page of
// its own (?group=quiz), with every game in it as a card, and the phone's Back goes back.
import { GROUPS, gamesIn, howMany, withQ } from './list';
import { siteRoot } from '../tvlock';
import { badges, esc, face, groupFace } from './face';
import { kidsOn, setKids } from '../kids';
import { lastGame } from '../handoff';

export function phoneMenu(join: () => void, asTv: () => void) {
  const r = new URLSearchParams(location.search).get('relay'), rq = r ? '&relay=' + encodeURIComponent(r) : '';
  const last = lastGame(), asked = () => { const id = new URLSearchParams(location.search).get('group'); return GROUPS.filter(g => g.id === id)[0] || null; };
  const address = (id: string) => (id ? '?group=' + id + rq : rq ? '?' + rq.slice(1) : location.pathname);
  /** the picked group's games, in place of the front page */
  const turn = () => {
    const g = asked(), old = document.getElementById('group'); if (old) old.remove(); document.getElementById('app')!.style.display = g ? 'none' : '';
    if (!g) { scrollTo(0, was); return; }
    document.body.insertAdjacentHTML('beforeend', `<div id="group"><button class="big alt" id="c-groups">‹ All groups</button><div class="title"><h1>${esc(g.name)}</h1><p>${esc(g.sub)}. ${gamesIn(g.id).some(x => x.solo) ? 'Play solo starts at once. Tap a picture to host it for friends' : 'Pick one to host on this phone'}</p></div>
      <div class="gcards">${gamesIn(g.id).map(x => { const a = `<a class="gcard hosttile" href="${siteRoot() + x.dir}?host${withQ(x, '&')}${rq}">${face(x)}${badges(x)}<small>${esc(x.sub)}</small></a>`; return x.solo ? `<div class="gwrap">${a}<a class="gsolo" href="${siteRoot() + x.dir}?host&solo${withQ(x, '&')}${rq}" aria-label="Play ${esc(x.name)} solo">▶ Play solo</a></div>` : a; }).join('')}</div></div>`);
    document.getElementById('c-groups')!.onclick = () => { if (history.state && history.state.hub) history.back(); else { history.replaceState(null, '', address('')); turn(); } };
    scrollTo(0, 0);
  };
  let was = 0; const leave = (then: () => void) => () => { removeEventListener('popstate', turn); then(); };
  document.body.className = 'phone';
  document.body.insertAdjacentHTML('beforeend', `<div id="app"><div class="hubhero" style="background-image:url('${siteRoot()}art/S0_quiz_phone.webp')"></div><div class="title"><h1>Christmas Games</h1><p>${howMany()} games for the TV and your phones</p></div>
    ${last ? `<a class="big" id="c-back" href="${siteRoot() + last.dir}?join=${last.code}${rq}">Back to the game<small>As ${esc(last.name)}, room ${last.code}</small></a>` : ''}
    <button class="big${last ? ' alt' : ''}" id="c-join">Join a game<small>Type the 4-letter code on the TV or the host's phone</small></button>
    <button class="big alt toggle" id="c-tv">Use this screen as the TV</button>
    <button class="big alt toggle" id="c-kids"></button>
    <p class="hubhead">No TV? Host a game on this phone</p>
    <div class="gstrips">${GROUPS.map(g => `<a class="gstrip" href="${address(g.id)}" data-g="${g.id}">${groupFace(g)}</a>`).join('')}</div>
    <p class="foot">Tip: if someone shows you a QR code, scan it with your camera to jump straight in.</p></div>`);
  const kids = document.getElementById('c-kids')!, word = () => { kids.innerHTML = `Kids playing: ${kidsOn() ? 'On' : 'Off'}<small>Gentle and easy choices when this phone hosts</small>`; kids.setAttribute('aria-pressed', String(kidsOn())); };
  word(); kids.onclick = () => { setKids(!kidsOn()); word(); };
  document.getElementById('c-join')!.onclick = leave(join);
  document.getElementById('c-tv')!.onclick = leave(asTv);
  Array.from(document.querySelectorAll<HTMLElement>('.gstrip')).forEach(t => { t.onclick = e => { e.preventDefault(); was = scrollY; history.pushState({ hub: 1 }, '', address(t.dataset.g || '')); turn(); }; });
  addEventListener('popstate', turn);
  if (asked()) turn();
}
