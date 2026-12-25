// Thin Ice: its own page, /thinice/. The rules, the TV and the phone; everything else is the party layer.
import { startParty } from '../party/main';
import { RULES, memory } from './engine';
import { IceTv } from './tv';
import { IcePhone } from './phone';
// subjects this screen has used before are kept back until the rest have had a turn
const KEY = 'thinice.used';
memory.load = () => { try { const l = JSON.parse(localStorage.getItem(KEY) || '[]'); return Array.isArray(l) ? l.filter(w => typeof w === 'string') : []; } catch { return []; } };
memory.save = l => { try { localStorage.setItem(KEY, JSON.stringify(l)); } catch { /* */ } };
startParty(RULES, new IceTv(), new IcePhone());
