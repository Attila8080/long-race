// Snap Crackers: its own page, /snap/. The rules, the TV and the phone; everything else is the party layer.
import { startParty } from '../party/main';
import { RULES, memory } from './engine';
import { SnapTv } from './tv';
import { SnapPhone } from './phone';
// pictures this screen has shown before are kept back until most of the rest have been used
const KEY = 'snap.seen';
memory.load = () => { try { const l = JSON.parse(localStorage.getItem(KEY) || '[]'); return Array.isArray(l) ? l.filter(n => typeof n === 'string') : []; } catch { return []; } };
memory.save = l => { try { localStorage.setItem(KEY, JSON.stringify(l)); } catch { /* */ } };
startParty(RULES, new SnapTv(), new SnapPhone());
