// One page, two faces: the TV board (host) and the phone controller.
// Phones arrive by the QR code, whose address carries ?join=CODE. Everything else opens the TV view.
import { startHost } from './host/main';
import { startPhone } from './play/main';

const q = new URLSearchParams(location.search);
if (q.has('join') || q.has('play')) startPhone(q.get('join') || '');
else startHost();
