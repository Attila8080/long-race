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
import { tvLocked, setTvLock, gameHref, siteRoot } from './tvlock';
import { installRemote } from './remote';
installRemote();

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
else if (q.has('tv') || board) tv();
else if (q.has('menu') ? !(phoneLike && !tvLocked()) : !phoneLike) tvHub();
else phoneHub();

function games() { return [
  { dir: '', name: 'Xmas Quiz', icon: '🦌', sub: 'Race the reindeer to the North Pole' },
  { dir: '1000/', name: '1000 to 1', icon: '🎭', sub: 'How many in a thousand would get it right?' },
  { dir: 'snakes/', name: 'Dad\'s Snakes & Ladders', icon: '🐍', sub: 'Phones are the dice. First to 100 wins' },
  { dir: 'race/', name: 'The Long Race', icon: '🛷', sub: 'Teams race around the world to deliver presents' },
  { dir: 'mystery/', name: 'Mistletoe Manor', icon: '🔍', sub: 'Who did it, with what, and where?' },
  { dir: 'champions/', name: 'Champions', icon: '🏆', sub: 'Team quiz. Vote, bet, buzz, steal' },
  { dir: 'mince/', name: 'Mince Words', icon: '🥧', sub: 'Guess the word, steal the pies. Teams or solo' },
]; }
function rq(sep: string) { const r = q.get('relay'); return r ? sep + 'relay=' + encodeURIComponent(r) : ''; }

// The TV's top menu: a big tile for each game, three to a row, or four smaller ones once there are more than six. Picking one makes this screen that game's TV, showing a big QR code to join.
function tvHub() {
  history.replaceState(null, '', '?menu' + rq('&'));
  document.body.className = 'hub';
  const draw = () => {
    const lock = tvLocked();
    document.body.innerHTML = `<div class="hubwrap"><h1>Christmas Games</h1><p class="hubsub">Pick a game. Everyone plays on their phones.</p>
      <div class="tiles${games().length > 6 ? ' many' : ''}">${games().map((g, i) => `<a class="tile" href="${gameHref(g.dir, true)}" data-i="${i}"><span class="ticon">${g.icon}</span><b>${g.name}</b><small>${g.sub}</small></a>`).join('')}</div>
      <div class="hubfoot"><a href="${siteRoot()}?watch${rq('&')}">📺 Show a phone's game here</a></div>
      <div class="hubfoot"><button id="c-lock">${lock ? '🔒 This screen is locked as the TV · Unlock' : 'Lock this screen as the TV'}</button><a href="?play${rq('&')}">Play on this device instead</a></div></div>`;
    document.getElementById('c-lock')!.onclick = () => { setTvLock(!lock); draw(); };
    (document.querySelector('.tile') as HTMLElement).focus();
  };
  draw();
}

// A phone opening the link: joining comes first; hosting without a TV is one tap more.
function phoneHub() {
  document.body.className = 'phone';
  document.body.insertAdjacentHTML('beforeend', `<div id="app"><div class="title"><h1>Christmas Games</h1><p>Xmas Quiz · 1000 to 1 · Snakes &amp; Ladders · The Long Race · Mistletoe Manor · Champions · Mince Words</p></div>
    <button class="big" id="c-join">Join a game<small>Type the 4-letter code on the TV or the host's phone</small></button>
    <p class="hubhead">No TV? Host a game on this phone</p>
    ${games().map(g => `<a class="big alt hosttile" href="${siteRoot() + g.dir}?host${rq('&')}"><span>${g.icon}</span> ${g.name}<small>${g.sub}</small></a>`).join('')}
    <button class="big alt toggle" id="c-tv">Use this screen as the TV</button>
    <p class="foot">Tip: if someone shows you a QR code, scan it with your camera to jump straight in.</p></div>`);
  document.getElementById('c-join')!.onclick = () => go('?play', () => phone(''));
  document.getElementById('c-tv')!.onclick = () => { document.body.innerHTML = ''; tvHub(); };
}
function go(path: string, then: () => void) { history.replaceState(null, '', path + extra()); document.body.innerHTML = ''; then(); }
function extra() { const r = q.get('relay'); return (r ? '&relay=' + encodeURIComponent(r) : '') + (board ? '&game=board' : ''); }
