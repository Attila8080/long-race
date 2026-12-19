// 1000 to 1: its own page (/1000/), separate from Quiz Race.
//   ?join=CODE  this phone joins a show      ?tv  this screen hosts the show
// A phone that opens the plain address is asked for the code; a laptop or TV hosts.
import { startHost } from './host';
import { startPhone } from './phone';

const q = new URLSearchParams(location.search);
const code = q.get('join') || q.get('room');
const phoneLike = matchMedia('(pointer: coarse)').matches && Math.min(innerWidth, innerHeight) < 700;
if (code !== null || q.has('play')) startPhone(code || '');
else if (q.has('tv') || !phoneLike) startHost();
else chooser();

function chooser() {
  document.body.className = 'phone kphone';
  document.body.insertAdjacentHTML('beforeend', `<div id="app"><div class="title"><h1 class="ktitle">1000 to 1</h1><p>How many in a thousand would get it right?</p></div>
    <button class="big" id="c-join">Join a show<small>The TV shows a 4-letter code</small></button>
    <button class="big alt" id="c-tv">Use this screen as the TV<small>Host the show here</small></button></div>`);
  const go = (path: string, then: () => void) => { const r = q.get('relay'); history.replaceState(null, '', path + (r ? '&relay=' + encodeURIComponent(r) : '')); document.body.innerHTML = ''; then(); };
  document.getElementById('c-join')!.onclick = () => go('?play', () => startPhone(''));
  document.getElementById('c-tv')!.onclick = () => go('?tv', startHost);
}
