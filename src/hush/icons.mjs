// Two that are nearly black are brightened, for the dark panels.
// Draws public/icons.png from the list in icons.ts, with this computer's Noto Color Emoji (Google, SIL Open Font Licence). Run: node src/hush/icons.mjs
import { chromium } from 'playwright-core';
import { build } from 'esbuild';
import { existsSync } from 'fs';
const src = (await build({ entryPoints: ['src/hush/icons.ts'], bundle: true, write: false, format: 'esm' })).outputFiles[0].text, { LIST, ACROSS, CELL } = await import('data:text/javascript,' + encodeURIComponent(src));
const exe = '/opt/pw-browsers/chromium', b = await chromium.launch(existsSync(exe) ? { executablePath: exe } : {}), rows = Math.ceil(LIST.length / ACROSS), p = await b.newPage({ viewport: { width: ACROSS * CELL, height: rows * CELL } });
await p.setContent(`<style>body{margin:0;background:none}div{float:left;width:${CELL}px;height:${CELL}px;overflow:hidden;text-align:center;font:${Math.round(CELL * 0.8)}px/${Math.round(CELL * 1.04)}px 'Noto Color Emoji'}</style>` + LIST.map(e => `<div${'🎵🔌'.includes(e) ? ' style="filter:brightness(2.1)"' : ''}>${e}</div>`).join(''));
await p.screenshot({ path: 'src/hush/public/icons.png', omitBackground: true }); await b.close(); console.log(LIST.length + ' icons');
