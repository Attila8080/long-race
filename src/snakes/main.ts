// Dad's Snakes and Ladders: its own page (/snakes/), separate from Quiz Race and 1000 to 1.
//   ?join=CODE  this phone joins a game      ?tv  this screen hosts the game
//   ?host       this phone runs the game (no TV needed) and plays too
//   ?watch=CODE this screen shows a game that a phone is hosting
// A phone that opens the plain address gets a chooser; a laptop or TV hosts.
import { startHost } from './host';
import { startPhone } from './phone';
import { startWatch } from './watch';
import { tvLocked } from '../tvlock';
import { installRemote } from '../remote';
installRemote();

const q = new URLSearchParams(location.search);
const code = q.get('join') || q.get('room');
const phoneLike = matchMedia('(pointer: coarse)').matches && Math.min(innerWidth, innerHeight) < 700;
const hostPhone = () => startPhone('', startHost({ headless: true }));
if (code !== null || q.has('play')) startPhone(code || '');
else if (q.has('host')) hostPhone();
else if (q.has('watch')) startWatch(q.get('watch') || '');
else if (q.has('tv') || !phoneLike || tvLocked()) startHost(); // a TV locked from the main menu skips the chooser
else chooser();

function chooser() {
  document.body.className = 'phone sphone';
  document.body.insertAdjacentHTML('beforeend', `<div id="app"><div class="title"><h1 class="stitle">Dad's Snakes<br>&amp; Ladders</h1><p>Up to 8 players · first to 100 wins</p></div>
    <button class="big" id="c-join">Join a game<small>The host shows a 4-letter code</small></button>
    <button class="big alt" id="c-host">Host a game on this phone<small>No TV needed. You play too</small></button>
    <button class="big alt" id="c-tv">Use this screen as the TV<small>Show the board here</small></button>
    <button class="big alt" id="c-watch">Show a phone's game here<small>For a TV, when a phone is hosting</small></button>
    ${otherGames()}</div>`);
  const go = (path: string, then: () => void) => { const r = q.get('relay'); history.replaceState(null, '', path + (r ? '&relay=' + encodeURIComponent(r) : '')); document.body.innerHTML = ''; then(); };
  document.getElementById('c-join')!.onclick = () => go('?play', () => startPhone(''));
  document.getElementById('c-host')!.onclick = () => go('?host', hostPhone);
  document.getElementById('c-tv')!.onclick = () => go('?tv', () => startHost());
  document.getElementById('c-watch')!.onclick = () => go('?watch', () => startWatch(''));
}

/** the other games on this site: Xmas Quiz one level up, 1000 to 1 next door */
export function otherGames(cls = 'big alt othergame') {
  const r = new URLSearchParams(location.search).get('relay'), rq = r ? '?relay=' + encodeURIComponent(r) : '';
  return `<a class="${cls}" href="../${rq}">Play Xmas Quiz instead<small>The Christmas quiz race to the North Pole</small></a>
    <a class="${cls}" href="../1000/${rq}">Play 1000 to 1 instead<small>Our puzzle show: how many in 1,000 would get it right?</small></a>`;
}
