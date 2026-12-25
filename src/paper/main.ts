// Paper Chain: its own page, /paper/. The rules, the TV and the phone; everything else is the party layer.
import { startParty } from '../party/main';
import { RULES, memory } from './engine';
import { PaperTv } from './tv';
import { PaperPhone } from './phone';
// questions this screen has asked before are kept back until the rest have had a turn; so is its longest chain
const KEY = 'paper.used', BEST = 'paper.best';
memory.load = () => { try { const l = JSON.parse(localStorage.getItem(KEY) || '[]'); return Array.isArray(l) ? l.filter(w => typeof w === 'string') : []; } catch { return []; } };
memory.save = l => { try { localStorage.setItem(KEY, JSON.stringify(l)); } catch { /* */ } };
memory.best = () => { try { return Math.max(0, Math.floor(+(localStorage.getItem(BEST) || 0))) || 0; } catch { return 0; } };
memory.keep = n => { try { localStorage.setItem(BEST, String(n)); } catch { /* */ } };
// the TV draws its lettering on a canvas, so give the font a moment to arrive
let begun = false; const begin = () => { if (!begun) { begun = true; startParty(RULES, new PaperTv(), new PaperPhone()); } };
setTimeout(begin, 1500); try { document.fonts.load("400 40px 'Bowlby One'").then(begin, begin); } catch { begin(); }
