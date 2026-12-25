// Champions: its own page, /champions/. The rules, the TV and the phone; everything else is the party layer.
import { startParty } from '../party/main';
import { RULES, memory } from './engine';
import { ChampionsTv } from './tv';
import { ChampionsPhone } from './phone';
// questions this screen has asked before are kept back until the rest have been used
const KEY = 'champions.asked';
memory.load = () => { try { const l = JSON.parse(localStorage.getItem(KEY) || '[]'); return Array.isArray(l) ? l.filter(n => typeof n === 'number') : []; } catch { return []; } };
memory.save = l => { try { localStorage.setItem(KEY, JSON.stringify(l)); } catch { /* */ } };
startParty(RULES, new ChampionsTv(), new ChampionsPhone());
