// Round Robin: its own page, /robin/. The rules, the TV and the phone; everything else is the party layer.
import { startParty } from '../party/main';
import { RULES, memory } from './engine';
import { RobinTv } from './tv';
import { RobinPhone } from './phone';
// phrases this screen has used before are kept back until the rest have had a turn
const KEY = 'robin.used';
memory.load = () => { try { const l = JSON.parse(localStorage.getItem(KEY) || '[]'); return Array.isArray(l) ? l.filter(w => typeof w === 'string') : []; } catch { return []; } };
memory.save = l => { try { localStorage.setItem(KEY, JSON.stringify(l)); } catch { /* */ } };
// the numbers on the wreath are painted once, so wait a moment for their lettering to arrive
let begun = false; const begin = () => { if (!begun) { begun = true; startParty(RULES, new RobinTv(), new RobinPhone()); } };
setTimeout(begin, 1500); try { document.fonts.load("40px 'Alfa Slab One'").then(begin, begin); } catch { begin(); }
