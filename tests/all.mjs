// Runs every test of the IU Arena build one after another, and fails if any of them failed. Run: npm run test:arena
import { spawnSync } from 'node:child_process';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
const here = dirname(fileURLToPath(import.meta.url)), bad = [];
for (const f of ['arena.test.mjs', 'parity.test.mjs', 'demo.test.mjs']) {
  console.log(`\n===== ${f} =====`); const r = spawnSync(process.execPath, [join(here, f)], { stdio: 'inherit' }); if (r.status !== 0) bad.push(f);
}
console.log(bad.length ? `\nFailed: ${bad.join(', ')}` : '\nAll test files passed'); process.exit(bad.length ? 1 : 0);
