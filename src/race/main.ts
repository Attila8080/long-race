// The Long Race: game four, on its own page (/race/). Linked from the main menu.
//   ?join=CODE  this phone joins a race      ?tv  this screen hosts the race
//   ?host       this phone runs the race (no TV needed) and plays too
//   ?watch=CODE this screen shows a race that a phone is hosting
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
else if (q.has('tv') || !phoneLike || tvLocked()) startHost();
else chooser();

function chooser() {
  document.body.className = 'phone rphone';
  document.body.insertAdjacentHTML('beforeend', `<div id="app"><div class="title"><h1 class="rtitle">The Long Race</h1><p>A race around the world · teams of 1 to 4</p></div>
    <button class="big" id="c-join">Join a race<small>The host shows a 4-letter code</small></button>
    <button class="big alt" id="c-host">Host a race on this phone<small>No TV needed. You play too</small></button>
    <button class="big alt" id="c-tv">Use this screen as the TV<small>Show the map here</small></button>
    <button class="big alt" id="c-watch">Show a phone's race here<small>For a TV, when a phone is hosting</small></button>
    <a class="big alt othergame" href="../${q.get('relay') ? '?relay=' + encodeURIComponent(q.get('relay')!) : ''}">Main menu<small>The other games</small></a></div>`);
  const go = (path: string, then: () => void) => { const r = q.get('relay'); history.replaceState(null, '', path + (r ? '&relay=' + encodeURIComponent(r) : '')); document.body.innerHTML = ''; then(); };
  document.getElementById('c-join')!.onclick = () => go('?play', () => startPhone(''));
  document.getElementById('c-host')!.onclick = () => go('?host', hostPhone);
  document.getElementById('c-tv')!.onclick = () => go('?tv', () => startHost());
  document.getElementById('c-watch')!.onclick = () => go('?watch', () => startWatch(''));
}
