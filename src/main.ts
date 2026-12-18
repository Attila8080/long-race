// One page, two games, two faces each: the TV (host) and the phone controller.
// Quiz Race is the default. The original board game still opens with ?game=board.
// Phones arrive by the QR code, whose address carries ?join=CODE. Everything else opens the TV view.
import { startHost } from './host/main';
import { startPhone } from './play/main';
import { startQuizHost } from './quiz/host';
import { startQuizPhone } from './quiz/phone';

const q = new URLSearchParams(location.search);
const board = q.get('game') === 'board';
const tv = board ? startHost : startQuizHost;
const phone = board ? startPhone : startQuizPhone;
// Brinkline-style room links (?room=CODE) work too.
// Someone who opens the plain address on a phone is asked which they want, since phones are usually players.
const code = q.get('join') || q.get('room');
const phoneLike = matchMedia('(pointer: coarse)').matches && Math.min(innerWidth, innerHeight) < 700;
if (code !== null || q.has('play') || q.has('friend')) phone(code || '');
else if (q.has('tv') || !phoneLike) tv();
else chooser();

function chooser() {
  document.body.className = 'phone';
  document.body.insertAdjacentHTML('beforeend', `<div id="app"><div class="title"><h1>The Long Race</h1><p>${board ? 'Christmas Eve · a race around the world' : 'Quiz Race to the North Pole'}</p></div>
    <button class="big" id="c-join">Join a game<small>Use this phone as your controller</small></button>
    <button class="big alt" id="c-tv">Show the race<small>Use this screen as the TV</small></button>
    <p class="foot">Tip: scan the QR code on the TV with your camera to jump straight in.</p></div>`);
  document.getElementById('c-join')!.onclick = () => { history.replaceState(null, '', '?play' + extra()); document.body.innerHTML = ''; phone(''); };
  document.getElementById('c-tv')!.onclick = () => { history.replaceState(null, '', '?tv' + extra()); document.body.innerHTML = ''; tv(); };
}
function extra() { const r = q.get('relay'); return (r ? '&relay=' + encodeURIComponent(r) : '') + (board ? '&game=board' : ''); }
