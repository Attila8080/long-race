// Mince Words: its own page, /mince/. The rules, the TV and the phone; everything else is the party layer.
import { startParty } from '../party/main';
import { RULES, memory } from './engine';
import { MinceTv } from './tv';
import { MincePhone } from './phone';
// words this screen has used before are kept back until the rest have had a turn
const KEY = 'mince.used';
memory.load = () => { try { const l = JSON.parse(localStorage.getItem(KEY) || '[]'); return Array.isArray(l) ? l.filter(w => typeof w === 'string') : []; } catch { return []; } };
memory.save = l => { try { localStorage.setItem(KEY, JSON.stringify(l)); } catch { /* */ } };
// the letters on the start picture are painted once, so wait a moment for their lettering to arrive
let begun = false; const begin = () => { if (!begun) { begun = true; startParty(RULES, new MinceTv(), new MincePhone()); } };
setTimeout(begin, 1500); try { document.fonts.load("40px 'Lilita One'").then(begin, begin); } catch { begin(); }
