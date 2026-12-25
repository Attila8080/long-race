// The front page: the games menu (src/menu/), and Xmas Quiz's several faces: the TV, the phone controller, a phone that hosts the whole game
// (no TV needed), and a TV that only watches a phone-hosted race.
// Quiz Race is the default. The original board game still opens with ?game=board.
//   ?join=CODE  phone joins a race        ?host   this phone hosts (and plays)
//   ?tv         this screen hosts as TV   ?watch=CODE  this screen shows a phone-hosted race
import { startHost } from './host/main';
import { startPhone } from './play/main';
import { startQuizHost } from './quiz/host';
import { startQuizPhone } from './quiz/phone';
import { startQuizWatch } from './quiz/watch';
import { tvLocked } from './tvlock';
import { tvMenu } from './menu/tv';
import { phoneMenu } from './menu/phone';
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
else if (q.has('menu') ? !(phoneLike && !tvLocked()) : !phoneLike) tvMenu();
else phoneMenu(() => go('?play', () => phone('')), () => { document.body.innerHTML = ''; tvMenu(); });

function go(path: string, then: () => void) { history.replaceState(null, '', path + extra()); document.body.innerHTML = ''; then(); }
function extra() { const r = q.get('relay'); return (r ? '&relay=' + encodeURIComponent(r) : '') + (board ? '&game=board' : ''); }
