// When a phone drops out in the middle of a game, the TV says how to get back in for a while: the room code is nowhere else on it by then.
// The party games have the same in src/party/stage.ts.

/** a saved game this fresh is one whose TV page has just reloaded: carry straight on, without asking */
export const justNow = (saved: { at?: number }) => Date.now() - (saved.at || 0) < 3 * 60e3;

const gone = new Map<string, number>(); // who, and since when
export function dropped(g: CanvasRenderingContext2D, playing: boolean, players: { rid: string; name: string; online: boolean; bot?: unknown }[], code: string) {

  const now = performance.now(), off = playing ? players.filter(p => !p.bot && !p.online) : [];
  gone.forEach((_, r) => { if (!off.some(p => p.rid === r)) gone.delete(r); });
  off.forEach(p => { if (!gone.has(p.rid)) gone.set(p.rid, now); });
  const late = off.filter(p => { const s = now - gone.get(p.rid)!; return s > 4000 && s < 120000; });
  if (!late.length || !code) return;
  const t = `${late.length > 1 ? late.length + ' phones' : late[0].name} dropped out. Get back in with code ${code}`;
  g.save(); g.font = '700 26px Nunito, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'alphabetic';
  const w = Math.min(1000, g.measureText(t).width + 60), x = 960 - w / 2;
  g.beginPath(); g.moveTo(x + 26, 10); g.arcTo(x + w, 10, x + w, 62, 26); g.arcTo(x + w, 62, x, 62, 26); g.arcTo(x, 62, x, 10, 26); g.arcTo(x, 10, x + w, 10, 26); g.closePath();
  g.fillStyle = 'rgba(20,10,30,.94)'; g.fill(); g.strokeStyle = '#e8b657'; g.lineWidth = 2; g.stroke(); g.fillStyle = '#fff'; g.fillText(t, 960, 45, w - 40); g.restore();
}
