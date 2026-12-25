// Stocking Fillers: its own page, /stocking/. The rules, the TV and the phone; everything else is the party layer.
import { startParty } from '../party/main';
import { RULES, memory } from './engine';
import { StockingTv } from './tv';
import { StockingPhone } from './phone';
// lines this screen has used before are kept back until the rest have had a turn
const KEY = 'stocking.used';
memory.load = () => { try { const l = JSON.parse(localStorage.getItem(KEY) || '[]'); return Array.isArray(l) ? l.filter(w => typeof w === 'string') : []; } catch { return []; } };
memory.save = l => { try { localStorage.setItem(KEY, JSON.stringify(l)); } catch { /* */ } };
// the TV draws its lettering on a canvas, so give the font a moment to arrive
let begun = false; const begin = () => { if (!begun) { begun = true; startParty(RULES, new StockingTv(), new StockingPhone()); } };
setTimeout(begin, 1500); try { document.fonts.load("700 40px 'DynaPuff'").then(begin, begin); } catch { begin(); }
