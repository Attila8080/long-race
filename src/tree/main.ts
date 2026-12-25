// Top of the Tree: its own page, /tree/. The rules, the TV and the phone; everything else is the party layer.
import { startParty } from '../party/main';
import { RULES, memory } from './engine';
import { TreeTv } from './tv';
import { TreePhone } from './phone';
// lists this screen has played before are kept back until the rest have been used
const KEY = 'tree.played';
memory.load = () => { try { const l = JSON.parse(localStorage.getItem(KEY) || '[]'); return Array.isArray(l) ? l.filter(n => typeof n === 'number') : []; } catch { return []; } };
memory.save = l => { try { localStorage.setItem(KEY, JSON.stringify(l)); } catch { /* */ } };
startParty(RULES, new TreeTv(), new TreePhone());
