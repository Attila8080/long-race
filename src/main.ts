// One page, two faces: the TV board (host) and the phone controller.
// Phones arrive by the QR code, whose address carries ?join=CODE. Everything else opens the TV view.
import { startHost } from './host/main';
import { startPhone } from './play/main';

const q = new URLSearchParams(location.search);
// Brinkline-style room links (?room=CODE) work too.
// Someone who opens the plain address on a phone is asked which they want, since phones are usually players.
const code = q.get('join') || q.get('room');
const phoneLike = matchMedia('(pointer: coarse)').matches && Math.min(innerWidth, innerHeight) < 700;
if (code !== null || q.has('play') || q.has('friend')) startPhone(code || '');
else if (q.has('tv') || !phoneLike) startHost();
else chooser();

function chooser() {
  document.body.className = 'phone';
  document.body.insertAdjacentHTML('beforeend', `<div id="app"><div class="title"><h1>The Long Race</h1><p>Christmas Eve · a race around the world</p></div>
    <button class="big" id="c-join">Join a game<small>Use this phone as your controller</small></button>
    <button class="big alt" id="c-tv">Show the board<small>Use this screen as the TV</small></button>
    <p class="foot">Tip: scan the QR code on the TV with your camera to jump straight in.</p></div>`);
  document.getElementById('c-join')!.onclick = () => { history.replaceState(null, '', '?play' + relayParam()); document.body.innerHTML = ''; startPhone(''); };
  document.getElementById('c-tv')!.onclick = () => { history.replaceState(null, '', '?tv' + relayParam()); document.body.innerHTML = ''; startHost(); };
}
function relayParam() { const r = q.get('relay'); return r ? '&relay=' + encodeURIComponent(r) : ''; }
