// Ticked Off!: its own page, /ticked/. The rules, the TV and the phone; everything else is the party layer.
import { startParty } from '../party/main';
import { RULES, memory } from './engine';
import { TickedTv } from './tv';
import { TickedPhone } from './phone';
// what this screen has asked before is kept back until the rest have had a turn
const KEY = 'ticked.used';
memory.load = () => { try { const l = JSON.parse(localStorage.getItem(KEY) || '[]'); return Array.isArray(l) ? l.filter(w => typeof w === 'string') : []; } catch { return []; } };
memory.save = l => { try { localStorage.setItem(KEY, JSON.stringify(l.slice(-600))); } catch { /* */ } };
startParty(RULES, new TickedTv(), new TickedPhone());
