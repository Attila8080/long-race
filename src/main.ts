// One page, two games, several faces: the TV, the phone controller, a phone that hosts the whole game
// (no TV needed), and a TV that only watches a phone-hosted race.
// Quiz Race is the default. The original board game still opens with ?game=board.
//   ?join=CODE  phone joins a race        ?host   this phone hosts (and plays)
//   ?tv         this screen hosts as TV   ?watch=CODE  this screen shows a phone-hosted race
import { startHost } from './host/main';
import { startPhone } from './play/main';
import { startQuizHost } from './quiz/host';
import { startQuizPhone } from './quiz/phone';
import { startQuizWatch } from './quiz/watch';
import { tvLocked, setTvLock, gameHref } from './tvlock';

const q = new URLSearchParams(location.search);
const board = q.get('game') === 'board';
const tv = board ? startHost : () => { startQuizHost(); };
const phone = board ? startPhone : (c: string) => startQuizPhone(c);
const hostPhone = () => { const api = startQuizHost({ headless: true }); startQuizPhone('', api); };
// Brinkline-style room links (?room=CODE) work too.
// Someone who opens the plain address on a phone (the short link) is asked what they want to do.
const code = q.get('join') || q.get('room');
const phoneLike = matchMedia('(pointer: coarse)').matches && Math.min(innerWidth, innerHeight) < 700;
if (code !== null || q.has('play') || q.has('friend')) phone(code || '');
else if (!board && q.has('host')) hostPhone();
else if (!board && q.has('watch')) startQuizWatch(q.get('watch') || '');
else if (q.has('menu')) gameMenu();
else if (q.has('tv') || (!phoneLike && board) || (!board && tvLocked())) tv();
else if (!phoneLike) tvChooser();
else chooser();

function chooser() {
  document.body.className = 'phone';
  document.body.insertAdjacentHTML('beforeend', `<div id="app"><div class="title"><h1>The Long Race</h1><p>${board ? 'Christmas Eve · a race around the world' : 'Quiz Race to the North Pole'}</p></div>
    <button class="big" id="c-join">Join a race<small>Someone else is hosting</small></button>
    ${board ? '' : '<button class="big alt" id="c-host">Host a race on this phone<small>Start a new race. No TV needed</small></button>'}
    <button class="big alt" id="c-tv">Use this screen as the TV<small>Show the race on a big screen</small></button>
    ${board ? '' : otherGame()}
    <p class="foot">Tip: if someone shows you a QR code, scan it with your camera to jump straight in.</p></div>`);
  document.getElementById('c-join')!.onclick = () => go('?play', () => phone(''));
  document.getElementById('c-host')?.addEventListener('click', () => go('?host', hostPhone));
  document.getElementById('c-tv')!.onclick = () => go('?tv', tv);
}
// a laptop or TV browser: run the race here, or show a race a phone is hosting
function tvChooser() {
  document.body.className = 'phone';
  document.body.insertAdjacentHTML('beforeend', `<div id="app"><div class="title"><h1>The Long Race</h1><p>Quiz Race to the North Pole</p></div>
    <button class="big" id="c-tv">Start a race on this screen<small>This screen runs the race; everyone plays on their phones</small></button>
    <button class="big alt" id="c-watch">Show a race a phone is hosting<small>Type the code from the host's phone</small></button>
    <button class="big alt toggle" id="c-join">Play on this device instead</button>${otherGame()}</div>`);
  document.getElementById('c-tv')!.onclick = () => go('?tv', tv);
  document.getElementById('c-watch')!.onclick = () => go('?watch', () => startQuizWatch(''));
  document.getElementById('c-join')!.onclick = () => go('?play', () => phone(''));
}
// the main menu: all three games. On a locked TV each one opens straight on its TV setup.
function gameMenu() {
  document.body.className = 'phone';
  const draw = () => {
    const lock = tvLocked();
    const games = [['', 'Xmas Quiz', 'The Christmas quiz race to the North Pole'], ['1000/', '1000 to 1', 'The theatre puzzle show'], ['snakes/', 'Dad\'s Snakes & Ladders', 'Phones are the dice']];
    document.body.innerHTML = `<div id="app"><div class="title"><h1>Pick a game</h1><p>${lock ? 'This screen is locked as the TV 🔒' : 'Christmas at the Hills and Brewers'}</p></div>
      ${games.map(([dir, name, sub], i) => `<a class="big ${i ? 'alt' : ''}" href="${gameHref(dir)}">${name}<small>${lock ? 'Opens on this TV, ready to set up' : sub}</small></a>`).join('')}
      <button class="big alt toggle" id="c-lock">${lock ? 'Unlock this TV' : 'Lock this screen as the TV'}<small>${lock ? 'Games will ask what this screen is for again' : 'Every game opens here as the TV, skipping the first question'}</small></button></div>`;
    document.getElementById('c-lock')!.onclick = () => { setTvLock(!lock); draw(); };
  };
  draw();
}
// the other games on this site, each on its own path: 1000 to 1 (/1000/) and Dad's Snakes & Ladders (/snakes/)
function otherGame() {
  const r = new URLSearchParams(location.search).get('relay'), rq = r ? '?relay=' + encodeURIComponent(r) : '';
  return `<a class="big alt othergame" href="1000/${rq}">Play 1000 to 1 instead<small>Our puzzle show: how many in 1,000 would get it right?</small></a>
    <a class="big alt othergame" href="snakes/${rq}">Play Dad's Snakes &amp; Ladders<small>Up to 8 players, with questions and jokers</small></a>`;
}
function go(path: string, then: () => void) { history.replaceState(null, '', path + extra()); document.body.innerHTML = ''; then(); }
function extra() { const r = q.get('relay'); return (r ? '&relay=' + encodeURIComponent(r) : '') + (board ? '&game=board' : ''); }
