// A short name for the relay's code as it stands. It changes only when the relay itself does. Run: node server/fingerprint.mjs
import { createHash } from 'crypto';
import { readFileSync } from 'fs';
export function fingerprint() {
  const h = createHash('sha256'); for (const f of ['worker.ts', 'room.ts', 'friends.ts', 'wrangler.toml']) h.update(readFileSync(new URL(f, import.meta.url)));
  return h.digest('hex').slice(0, 16);
}
if (process.argv[1] && process.argv[1].endsWith('fingerprint.mjs')) console.log(fingerprint());
