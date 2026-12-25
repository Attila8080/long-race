// Gingerbread Getaway: its own page, /getaway/. The rules, the TV and the phone; everything else is the party layer.
import { startParty } from '../party/main';
import { RULES, memory } from './engine';
import { GetawayTv } from './tv';
import { GetawayPhone } from './phone';
// questions this screen has asked before are kept back until the rest have been used
const KEY = 'getaway.asked';
memory.load = () => { try { const l = JSON.parse(localStorage.getItem(KEY) || '[]'); return Array.isArray(l) ? l.filter(t => typeof t === 'string') : []; } catch { return []; } };
memory.save = l => { try { localStorage.setItem(KEY, JSON.stringify(l)); } catch { /* */ } };
startParty(RULES, new GetawayTv(), new GetawayPhone());
