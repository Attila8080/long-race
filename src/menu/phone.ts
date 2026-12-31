// A phone opening the site: joining comes first; below it, every game as a card, to host one on this phone without a TV.
import { GAME_LIST } from './list';
import { siteRoot } from '../tvlock';
import { esc, face } from './face';
import { kidsOn, setKids } from '../kids';
import { lastGame } from '../handoff';

export function phoneMenu(join: () => void, asTv: () => void) {
  const r = new URLSearchParams(location.search).get('relay'), rq = r ? '&relay=' + encodeURIComponent(r) : '';
  const last = lastGame();
  document.body.className = 'phone';
  document.body.insertAdjacentHTML('beforeend', `<div id="app"><div class="hubhero" style="background-image:url('${siteRoot()}art/S0_quiz_phone.webp')"></div><div class="title"><h1>Christmas Games</h1><p>${GAME_LIST.length} games for the TV and your phones</p></div>
    ${last ? `<a class="big" id="c-back" href="${siteRoot() + last.dir}?join=${last.code}${rq}">Back to the game<small>As ${esc(last.name)}, room ${last.code}</small></a>` : ''}
    <button class="big${last ? ' alt' : ''}" id="c-join">Join a game<small>Type the 4-letter code on the TV or the host's phone</small></button>
    <button class="big alt toggle" id="c-tv">Use this screen as the TV</button>
    <button class="big alt toggle" id="c-kids"></button>
    <p class="hubhead">No TV? Host a game on this phone</p>
    <div class="gcards">${GAME_LIST.map(g => `<a class="gcard hosttile" href="${siteRoot() + g.dir}?host${rq}">${face(g)}<small>${esc(g.sub)}</small></a>`).join('')}</div>
    <p class="foot">Tip: if someone shows you a QR code, scan it with your camera to jump straight in.</p></div>`);
  const kids = document.getElementById('c-kids')!, word = () => { kids.innerHTML = `Kids playing: ${kidsOn() ? 'On' : 'Off'}<small>Gentle and easy choices when this phone hosts</small>`; kids.setAttribute('aria-pressed', String(kidsOn())); };
  word(); kids.onclick = () => { setKids(!kidsOn()); word(); };
  document.getElementById('c-join')!.onclick = join;
  document.getElementById('c-tv')!.onclick = asTv;
}
