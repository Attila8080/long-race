// Tournament Night: its own page, /cup/. The rules, the TV and the phone; everything else is the party layer.
import { startParty } from '../party/main';
import { RULES } from './engine';
import { CupTv } from './tv';
import { CupPhone } from './phone';
// the TV draws its lettering on a canvas, so give the font a moment to arrive
let begun = false; const begin = () => { if (!begun) { begun = true; startParty(RULES, new CupTv(), new CupPhone()); } };
setTimeout(begin, 1500); try { document.fonts.load("400 40px 'Bungee'").then(begin, begin); } catch { begin(); }
