// Fool's Gold: its own page, /gold/. The rules, the TV and the phone; everything else is the party layer.
import { startParty } from '../party/main';
import { RULES } from './engine';
import { GoldTv } from './tv';
import { GoldPhone } from './phone';
// the TV draws its lettering on a canvas, so give the font a moment to arrive
let begun = false; const begin = () => { if (!begun) { begun = true; startParty(RULES, new GoldTv(), new GoldPhone()); } };
setTimeout(begin, 1500); try { document.fonts.load('40px Limelight').then(begin, begin); } catch { begin(); }
