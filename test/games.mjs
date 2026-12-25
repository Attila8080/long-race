// Runs the games' own tests, found by name, so a new game needs no line in package.json.
//   npm run gametest               every game's rules, test/<folder>.ts
//   npm run gametest -- mince      just that one
//   npm run gamee2e -- mince       test/<folder>-e2e.mjs in headless Chromium, after a build
import { spawn, spawnSync } from 'child_process';
import { existsSync } from 'fs';
import { cpus } from 'os';
import { build } from 'esbuild';
import { readGames, menuList } from '../games.mjs';

const args = process.argv.slice(2), e2e = args.includes('--e2e'), only = args.filter(a => a[0] !== '-');
const all = readGames().map(g => g.folder), file = g => (e2e ? `test/${g}-e2e.mjs` : `test/${g}.ts`);
for (const g of only) if (!all.includes(g) || !existsSync(file(g))) { console.log(`no test for "${g}"; games: ${all.join(', ')}`); process.exit(1); }
if (e2e && !only.length) { console.log('say which game, such as: npm run gamee2e -- mince'); process.exit(1); }
const list = (only.length ? only : all).filter(g => existsSync(file(g)));
if (e2e) {
  if (spawnSync('node', ['build.mjs'], { stdio: 'inherit' }).status) process.exit(1);
  await build({ entryPoints: ['server/node-relay.ts'], bundle: true, platform: 'node', format: 'esm', packages: 'external', outfile: 'test/.relay.mjs', logLevel: 'warning' });
}
let failed = [];
async function run(g) {
  let f = file(g);
  if (!e2e) { f = `test/.${g}.mjs`; await build({ entryPoints: [file(g)], bundle: true, platform: 'node', format: 'esm', outfile: f, logLevel: 'warning', define: { __GAMES__: JSON.stringify(menuList()) } }); }
  const p = spawn('node', ['--no-warnings', f]); let out = '';
  if (e2e) { p.stdout.pipe(process.stdout); p.stderr.pipe(process.stderr); } else { p.stdout.on('data', d => { out += d; }); p.stderr.on('data', d => { out += d; }); }
  const code = await new Promise(ok => p.on('close', ok));
  if (code) failed.push(g);
  if (!e2e) console.log(`--- ${g}${code ? ' FAILED' : ''}\n${out.trimEnd()}`);
}
const queue = list.slice();
await Promise.all(Array.from({ length: e2e ? 1 : Math.max(1, Math.min(4, cpus().length)) }, async () => { while (queue.length) await run(queue.shift()); }));
const untested = all.filter(g => !existsSync(`test/${g}.ts`));
console.log(failed.length ? 'FAILED: ' + failed.join(', ') : `${list.length} games passed`, untested.length && !e2e ? `(no test: ${untested.join(', ')})` : '');
process.exit(failed.length ? 1 : 0);
