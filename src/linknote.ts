// The line at the top of a phone while it can't reach the game: what it is waiting for, and a tap to try at once.
import type { RelayClient } from './net/relay';

/** tv: is there a TV, or does another phone run the game? */
export function linkWords(why: string | undefined, tv: boolean) {
  return why === 'tab' ? 'Playing in another tab. Tap here to play in this one' : why === 'host' ? (tv ? 'Waiting for the TV…' : "Waiting for the host's phone…") : 'Reconnecting…';
}
export function linkNote(el: HTMLElement, client: () => RelayClient | null) {
  let since = 0; el.setAttribute('role', 'status'); el.onclick = () => { since = Date.now(); client()?.wake(); };
  // it nearly always comes back within seconds: only after that is there something to tap
  setInterval(() => { if (el.hidden) since = 0; else if (!since) since = Date.now(); el.classList.toggle('long', !!since && Date.now() - since > 6000 && !/Tap/.test(el.textContent || '')); }, 500);
}
