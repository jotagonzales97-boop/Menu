// Stop hook: typecheck + tests must pass before Claude finishes a turn.
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';

const input = JSON.parse(fs.readFileSync(0, 'utf8') || '{}');
if (input.stop_hook_active) process.exit(0);

for (const script of ['typecheck', 'test']) {
  const r = spawnSync('npm', ['run', '--silent', script], { encoding: 'utf8', shell: true });
  if (r.status !== 0) {
    const out = `${r.stdout}\n${r.stderr}`.trim().split('\n').slice(-40).join('\n');
    console.error(`Quality gate failed at "npm run ${script}". Fix it before finishing:\n\n${out}`);
    process.exit(2);
  }
}
