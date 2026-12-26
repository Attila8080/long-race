// The little pictures: presents, pets, plugs and the rest. TVs and older phones only have the emoji that were about when they were made, and a missing one
// shows as an empty box or as nothing. So the game brings its own, all on one sheet, public/icons.png, in this order. After adding one: node src/hush/icons.mjs
export const LIST = ('⚽ 🎨 🎸 🎺 🐟 🐢 🐦 🐰 🐱 🐶 🐻 📖 🔭 🔴 🔵 🚂 🚲 🛹 🟡 🟢 🤖 🥁 ⏰ ❤️ 🌡️ 🍪 🎈 🎵 👃 👻 💇 💧 🔦 🚪 🚽 🧦 ⚡ ⛪ ✅ ✋ ❓ 🎁 🎄 🏠 👂 👆 💡 📱 🔌 🛑 🤫 🦌 🦶 🧝 🧩 🧱 🧸 🪢 💛 😭 😴').split(' ');
export const ACROSS = 8, CELL = 112;
const DOWN = Math.ceil(LIST.length / ACROSS);
/** on a phone: as big as the words it is among */
export const icon = (e: string) => { const i = LIST.indexOf(e); return i < 0 ? e : `<em class="hic" style="background-position:${(i % ACROSS) * (100 / (ACROSS - 1))}% ${Math.floor(i / ACROSS) * (100 / (DOWN - 1))}%"></em>`; };
let sheet: HTMLImageElement | null = null, ready = false, tries = 0;
/** fetch the sheet, and again if the line was down */
export function fetchIcons() { if (sheet || typeof Image === 'undefined') return; const im = sheet = new Image(); im.onload = () => { ready = true; }; im.onerror = () => { sheet = null; if (tries++ < 5) setTimeout(fetchIcons, 2000 * tries); }; im.src = 'icons.png'; }
/** on the TV, with its middle here. False if it isn't there to draw */
export function drawIcon(g: CanvasRenderingContext2D, e: string, x: number, y: number, size: number): boolean { fetchIcons(); const i = LIST.indexOf(e); if (!ready || i < 0) return false; const w = size * 1.18; g.drawImage(sheet!, (i % ACROSS) * CELL, Math.floor(i / ACROSS) * CELL, CELL, CELL, x - w / 2, y - w / 2, w, w); return true; }
