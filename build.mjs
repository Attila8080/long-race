// Builds the whole game into one HTML file (dist/index.html), plus any art and audio files next to it.
// Adapted from Brinkline's build. Run: npm run build   (add --min to minify)
import { build } from 'esbuild';
import { readFileSync, writeFileSync, mkdirSync, readdirSync, copyFileSync, existsSync } from 'fs';
// RELAY_URL: address of the online relay (set by the deploy workflow). Empty = phones cannot join.
const relay = (process.env.RELAY_URL || '').trim();
// art/ and audio/: files named by the asset plan's IDs (A1_keyart.png, B1_board.png, M2_calm.m4a ...).
// The game looks for the IDs it knows; anything missing falls back to the drawn placeholder.
const list = (dir, re) => (existsSync(dir) ? readdirSync(dir).filter(f => re.test(f)).sort() : []);
const art = list('art', /^[A-Z][0-9]_[a-z0-9_]+\.(png|jpg|webp)$/);
const audio = list('audio', /^[A-Z][0-9]_[a-z0-9_]+\.(m4a|mp3|ogg|wav)$/);
const r = await build({ entryPoints: ['src/main.ts'], bundle: true, format: 'iife', target: 'es2020', minify: process.argv.includes('--min'), write: false,
  define: { __RELAY_URL__: JSON.stringify(relay), __ART__: JSON.stringify(art), __AUDIO__: JSON.stringify(audio) } });
const js = r.outputFiles[0].text.replace(/<\/script/gi, '<\\/script');
const html = readFileSync('index.html', 'utf8');
mkdirSync('dist', { recursive: true });
writeFileSync('dist/index.html', html.replace('/*BUNDLE*/', () => js));
for (const [dir, files] of [['art', art], ['audio', audio]]) {
  if (!files.length) continue;
  mkdirSync('dist/' + dir, { recursive: true });
  for (const f of files) copyFileSync(dir + '/' + f, 'dist/' + dir + '/' + f);
}
console.log('built', (js.length / 1024).toFixed(1) + ' KB', relay ? 'relay ' + relay : '(no relay: set RELAY_URL or add ?relay= to the page address)', art.length + ' art files', audio.length + ' audio files');
