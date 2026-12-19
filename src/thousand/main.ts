// 1000 to 1: its own page (/1000/), separate from Quiz Race.
//   ?join=CODE  this phone joins a show      ?tv  this screen hosts the show
//   ?host       this phone runs the show (no TV needed) and plays too
//   ?watch=CODE this screen shows a show that a phone is hosting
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
  document.body.className = 'phone kphone';
  document.body.insertAdjacentHTML('beforeend', `<div id="app"><div class="title"><h1 class="ktitle">1000 to 1</h1><p>How many in a thousand would get it right?</p></div>
    <button class="big" id="c-join">Join a show<small>The host shows a 4-letter code</small></button>
    <button class="big alt" id="c-host">Host a show on this phone<small>No TV needed. You play too</small></button>
    <button class="big alt" id="c-tv">Use this screen as the TV<small>Host the show here</small></button>
    <button class="big alt" id="c-watch">Show a phone's show here<small>For a TV, when a phone is hosting</small></button>
    <a class="big alt othergame" href="${quizRaceHref()}">Play Xmas Quiz instead<small>The Christmas quiz race to the North Pole</small></a>
    <a class="big alt othergame" href="${quizRaceHref('snakes/')}">Play Dad's Snakes &amp; Ladders<small>Up to 8 players, with questions and jokers</small></a></div>`);
  const go = (path: string, then: () => void) => { const r = q.get('relay'); history.replaceState(null, '', path + (r ? '&relay=' + encodeURIComponent(r) : '')); document.body.innerHTML = ''; then(); };
  document.getElementById('c-join')!.onclick = () => go('?play', () => startPhone(''));
  document.getElementById('c-host')!.onclick = () => go('?host', hostPhone);
  document.getElementById('c-tv')!.onclick = () => go('?tv', () => startHost());
  document.getElementById('c-watch')!.onclick = () => go('?watch', () => startWatch(''));
}

/** the other game on this site, one level up */
export function quizRaceHref(path = '') { const r = q.get('relay'); return '../' + path + (r ? '?relay=' + encodeURIComponent(r) : ''); }
