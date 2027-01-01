// The front door every party-layer game shares.
//   ?join=CODE  this phone joins a game      ?tv  this screen hosts the game
//   ?host       this phone runs the game (no TV needed) and plays too
//   &solo       with ?host or ?tv: somebody plays alone, so there is no lobby and it starts by itself. On a phone nothing leaves the phone (loop.ts)
//   ?watch=CODE this screen shows a game that a phone is hosting
// A phone that opens the plain address gets a chooser; a laptop or TV hosts.
import { installRemote } from '../remote';
import { tvLocked, menuHref } from '../tvlock';
import type { GameRules, PhoneGame, TvGame } from './types';
import { startHost } from './host';
import { startPhone } from './phone';
import { phoneHero } from './start';
import { startWatch } from './watch';

export function startParty(G: GameRules, tv: TvGame, phone: PhoneGame) {
  installRemote();
  const q = new URLSearchParams(location.search), code = q.get('join') || q.get('room'), rq = q.get('relay');
  const phoneLike = matchMedia('(pointer: coarse)').matches && Math.min(innerWidth, innerHeight) < 700;
  const hostPhone = () => startPhone(G, phone, tv, '', startHost(G, null));
  if (code !== null || q.has('play')) startPhone(G, phone, tv, code || '');
  else if (q.has('host') || (G.solo && q.has('solo') && !q.has('tv') && phoneLike && !tvLocked())) hostPhone();
  else if (q.has('watch')) startWatch(G, tv, q.get('watch') || '');
  else if (q.has('tv') || !phoneLike || tvLocked()) startHost(G, tv);
  else {
    document.body.className = 'phone party-phone ' + G.id;
    document.body.insertAdjacentHTML('beforeend', `<div id="app">${phoneHero(phone.start)}<div class="title"><h1 class="ptitle">${G.title}</h1><p>${G.tagline}</p></div>
      ${G.solo ? '<button class="big go" data-go="host&solo">▶ Play solo<small>Just you, on this phone. Starts at once</small></button>' : ''}
      <button class="big${G.solo ? ' alt' : ''}" data-go="play">Join a game<small>The TV or the host shows a 4-letter code</small></button>
      <button class="big alt" data-go="host">Host a game on this phone<small>No TV needed. You play too</small></button>
      <button class="big alt" data-go="tv">Use this screen as the TV<small>Show the board here</small></button>
      <button class="big alt" data-go="watch">Show a phone's game here<small>For a TV, when a phone is hosting</small></button>
      <a class="big alt" href="${menuHref()}">Main menu<small>All the games</small></a></div>`);
    const go: Record<string, () => void> = { play: () => startPhone(G, phone, tv, ''), host: hostPhone, 'host&solo': hostPhone, tv: () => { startHost(G, tv); }, watch: () => startWatch(G, tv, '') };
    Array.from(document.querySelectorAll<HTMLElement>('[data-go]')).forEach(b => { b.onclick = () => { const k = b.dataset.go!; history.replaceState(null, '', '?' + k + (rq ? '&relay=' + encodeURIComponent(rq) : '')); document.body.innerHTML = ''; go[k](); }; });
  }
}
