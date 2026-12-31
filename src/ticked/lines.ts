// What Tock the stopwatch says. voices.mjs records them as audio/I9_tock_<what>_<number>.m4a. The words are on the screen as well.
import type { View } from './engine';
export const LINES: Record<string, string[]> = {
  intro: ['I am Tock. I have never lost a second in my life. Let us see how many you waste.'],
  pick: ['Four answers. One of them is right. Chop chop!'],
  tf: ['True, or false? Even you can manage that.'],
  duel: ['This, or that? Do not dither.'],
  brain: ['Brains on. If you brought one.'],
  mix: ['The final countdown. Everything is worth double!'],
  dead: ['Stop me dead on the second. No peeking!', 'Now you see me. Now you do not.'],
  dead0: ['Dead on! Who taught you that?'],
  dead1: ['Close. For an amateur.', 'I have seen sundials do better.'],
  wind: ['Ten seconds! Wind me up! Faster, faster!', 'I am running down! Wind, wind, wind!'],
  wound: ['Ooh! That tickles!', 'Oh, very well. Have some more.'],
  saved0: ['What? I had stopped! That is cheating!', 'Saved by the bell. I hate that.'],
  gasp: ['Stopped! Unless somebody wants to pay.', 'Time is up. Going once. Going twice.'],
  buy: ['Time is money, my friend.', 'Sold!'],
  done: ['Time! Pens down, thumbs up.', 'And stop! I win. I always win.'],
  over: ['Fine. You were quick. I am still ticked off.'],
};
export const clipOf = (k: string, i: number) => `I9_tock_${k}_${i + 1}`;
/** what he says at this moment, the same on every screen. '' for nothing */
export function cue(v: View): { clip: string; t: string } | null {
  let k: string = v.phase.k; if (k === 'card') k = v.kind; else if (k === 'deadshow') { const d = v.dead!; if (!d.best) return null; k = Math.abs(d.press![d.best] - d.target) <= 0.05 ? 'dead0' : 'dead1'; } else if (k === 'show') { if (!v.ask!.won || v.clock > v.ask!.won! * v.sec + 5) return null; k = 'saved0'; } else if (k === 'saved') k = 'buy'; else if (k === 'wound' && !v.wind!.secs) return null;
  const l = LINES[k]; if (!l) return null; const i = v.round % l.length; return { clip: clipOf(k, i), t: l[i] };
}
