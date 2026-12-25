// Window Shoppers: its own page, /shoppers/. The rules, the TV and the phone; everything else is the party layer.
import { startParty } from '../party/main';
import { RULES, memory } from './engine';
import { ShoppersTv } from './tv';
import { ShoppersPhone } from './phone';
// prizes this screen has shown before are kept back until the rest have had a turn
const KEY = 'shoppers.used';
memory.load = () => { try { const l = JSON.parse(localStorage.getItem(KEY) || '[]'); return Array.isArray(l) ? l.filter(w => typeof w === 'string') : []; } catch { return []; } };
memory.save = l => { try { localStorage.setItem(KEY, JSON.stringify(l)); } catch { /* */ } };
startParty(RULES, new ShoppersTv(), new ShoppersPhone());
