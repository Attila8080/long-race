// Records the presenters' lines from hosts.ts with Google's text-to-speech, and levels them: node src/moon/voices.mjs [who_number ...]
// Writes audio/M4_moon_cass_1.m4a and so on (needs ffmpeg, and a key in GEMINI_API_KEY unless the network adds one). Lines already there are skipped
// unless named. The lines and nothing else are sent.
import { build } from 'esbuild';
import { spawnSync, spawn } from 'node:child_process';
import { existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
const ROOT = join(dirname(fileURLToPath(import.meta.url)), '../..'), MODEL = process.env.TTS_MODEL || 'gemini-3.1-flash-tts-preview';
const js = (await build({ entryPoints: [join(ROOT, 'src/moon/hosts.ts')], bundle: true, write: false, format: 'esm' })).outputFiles[0].text;
const { LINES, clipOf } = await import('data:text/javascript;base64,' + Buffer.from(js).toString('base64'));
const VOICE = { cass: ['Sulafat', 'warm, relaxed and cheerful, at an easy, unhurried conversational pace, keeping the voice low and natural even when excited'], panda: ['Charon', 'deep and relaxed, dry, friendly and mischievous, at a brisk natural pace'], logi: ['Fenrir', 'young, loud, daft and giggling, at a lively pace'] };
const ACCENT = { logi: 'an ordinary, neutral English accent, not a regional one' };
const only = process.argv.slice(2);
const todo = LINES.map((l, i) => ({ ...l, f: clipOf(i) })).filter(l => (only.length ? only.some(o => l.f.endsWith(o)) : !existsSync(join(ROOT, 'audio', l.f + '.m4a'))));
const post = body => new Promise(ok => { const p = spawn('curl', ['-s', '-m', '60', '-H', 'content-type: application/json', '-H', 'x-goog-api-key: ' + (process.env.GEMINI_API_KEY || 'none'), '-d', '@-', `https://generativelanguage.googleapis.com/v1beta/models/${MODEL}:generateContent`]); let o = ''; p.stdout.on('data', d => { o += d; }); p.on('close', () => { try { ok(JSON.parse(o)); } catch { ok({}); } }); p.stdin.end(JSON.stringify(body)); });
let bad = 0;
async function one(l) {
  const [voiceName, how] = VOICE[l.who];
  for (let n = 0; n < 3; n++) {
    const j = await post({ contents: [{ parts: [{ text: `Read this aloud as a cheeky TV presenter with ${ACCENT[l.who] || 'a strong, natural Geordie accent from Newcastle upon Tyne'}, ${how}: ${l.t}` }] }], generationConfig: { responseModalities: ['AUDIO'], speechConfig: { voiceConfig: { prebuiltVoiceConfig: { voiceName } } } } });
    const p = j.candidates?.[0]?.content?.parts?.find(x => x.inlineData);
    if (p) {
      // no silence at either end, and every line as loud as the next
      const r = spawnSync('ffmpeg', ['-y', '-v', 'error', '-f', 's16le', '-ar', '24000', '-ac', '1', '-i', '-', '-af', 'silenceremove=start_periods=1:start_threshold=-45dB,areverse,silenceremove=start_periods=1:start_threshold=-45dB,areverse,loudnorm=I=-16:TP=-1.5,aresample=32000', '-c:a', 'aac', '-b:a', '56k', '-movflags', '+faststart', join(ROOT, 'audio', l.f + '.m4a')], { input: Buffer.from(p.inlineData.data, 'base64') });
      if (!r.status) { console.log(l.f); return; } console.log(String(r.stderr));
    } else if (n === 2) console.log(l.f, JSON.stringify(j).slice(0, 300));
    await new Promise(r => setTimeout(r, 4000 * (n + 1)));
  } bad++;
}
await Promise.all([0, 1].map(async () => { while (todo.length) await one(todo.shift()); }));
if (bad) { console.log(bad + ' not made'); process.exit(1); }
