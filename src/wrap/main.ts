// Wrap Stars: its own page, /wrap/. The rules, the TV and the phone; everything else is the party layer.
import { startParty } from '../party/main';
import { RULES, memory } from './engine';
import { WrapTv } from './tv';
import { WrapPhone } from './phone';
// Insane, once opened, stays open on this screen
const KEY = 'wrap.insane';
memory.open = () => { try { return localStorage.getItem(KEY) === '1'; } catch { return false; } };
memory.keep = () => { try { localStorage.setItem(KEY, '1'); } catch { /* */ } };
startParty(RULES, new WrapTv(), new WrapPhone());
