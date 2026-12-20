// Removing a player. The host (the TV, or the phone running the game) can throw out someone who shouldn't be
// in the room, such as a stranger who guessed the code. The relay closes their connection, the game forgets them
// (in the lobby) or marks them gone (mid-game), and if the same phone tries to come back during this game it is
// turned away again.

export type Seat = { rid: string; name: string };

export class Bouncer {
  private banned = new Set<string>();
  constructor(private peers: Map<number, string>, private send: () => ((d: any) => void) | null) {}
  isBanned(rid: string) { return this.banned.has(rid); }
  /** close every connection this player has, and keep them out for the rest of this game */
  remove(rid: string) {
    if (!rid) return;
    this.banned.add(rid);
    const send = this.send();
    for (const [id, p] of [...this.peers]) if (p === rid) { this.peers.delete(id); try { send?.({ k: 'kick', id }); } catch { /* */ } }
  }
  /** a banned phone that tried to come back */
  refuse(id: number) { try { this.send()?.({ k: 'kick', id }); } catch { /* */ } }
}

function esc(t: string) { return String(t).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]!)); }

/** "Remove a player" for the TV's Options panel (cls 'tvbtn') or the hosting phone's card. Two taps: pick, then confirm. */
export function kickHtml(seats: Seat[], asking: string, cls: string, prefix = '') {
  if (!seats.length) return '';
  const who = seats.find(p => p.rid === asking);
  if (who) return `<div class="kickask"><span>Remove <b>${esc(who.name)}</b> from the game?</span>
    <button class="${cls} go" data-a="${prefix}kickyes" data-r="${esc(who.rid)}">Yes, remove</button><button class="${cls}" data-a="${prefix}kickno">Cancel</button></div>`;
  return seats.map(p => `<button class="${cls}" data-a="${prefix}kick" data-r="${esc(p.rid)}">✕ ${esc(p.name)}</button>`).join('');
}
