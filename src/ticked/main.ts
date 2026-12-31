// Ticked Off!: its own page, /ticked/. The rules, the TV and the phone; everything else is the party layer.
import { startParty } from '../party/main';
import { RULES, memory } from './engine';
import { TickedTv } from './tv';
import { repaint } from './scene';
import { TickedPhone } from './phone';
// what this screen has asked before is kept back until the rest have had a turn
const KEY = 'ticked.used';
memory.load = () => { try { const l = JSON.parse(localStorage.getItem(KEY) || '[]'); return Array.isArray(l) ? l.filter(w => typeof w === 'string') : []; } catch { return []; } };
memory.save = l => { try { localStorage.setItem(KEY, JSON.stringify(l.slice(-600))); } catch { /* */ } };
// the numbers on the watch are painted once, so wait a moment for their lettering to arrive. If it is later than that, they are painted again
let begun = false; const begin = () => { if (!begun) { begun = true; startParty(RULES, new TickedTv(), new TickedPhone()); } };
setTimeout(begin, 1500); try { document.fonts.load('40px Bungee').then(() => { repaint(); begin(); }, begin); } catch { begin(); }
