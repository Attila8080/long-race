// 1000 to 1: the Hall of Fame, a scoreboard that lasts between games. It is kept on the device that runs
// the game (the TV's browser), per group ("Family" unless the host renames it), best score per player.

export interface Entry { name: string; score: number; rung: number; date: string; games: number }
const KEY = 'thousand.board.v1';

export class Board {
  group = 'Family';
  private all: Record<string, Entry[]> = {};
  constructor() {
    try { const d = JSON.parse(localStorage.getItem(KEY) || 'null'); if (d && d.all) { this.all = d.all; this.group = d.group || 'Family'; } } catch { /* */ }
  }
  private save() { try { localStorage.setItem(KEY, JSON.stringify({ all: this.all, group: this.group })); } catch { /* */ } }
  setGroup(g: string) { this.group = g.trim().slice(0, 24) || 'Family'; this.save(); }
  groups() { return Object.keys(this.all); }
  top(n: number): Entry[] { return (this.all[this.group] || []).slice().sort((a, b) => b.score - a.score || a.rung - b.rung).slice(0, n); }
  /** record one finished game: each human's score, and the lowest rung they got right */
  record(results: { name: string; score: number; rung: number }[]) {
    const list = this.all[this.group] || (this.all[this.group] = []);
    const date = new Date().toISOString().slice(0, 10);
    for (const r of results) {
      const key = r.name.trim().toLowerCase(); if (!key) continue;
      const e = list.find(x => x.name.trim().toLowerCase() === key);
      if (!e) list.push({ name: r.name, score: r.score, rung: r.rung, date, games: 1 });
      else { e.games++; if (r.score > e.score) { e.score = r.score; e.date = date; } if (r.rung && (!e.rung || r.rung < e.rung)) e.rung = r.rung; }
    }
    this.save();
  }
  clear() { delete this.all[this.group]; this.save(); }
}
