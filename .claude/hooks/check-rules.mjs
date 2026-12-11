// PostToolUse hook: runs the architecture/design rules on the file Claude just edited.
// Exit 2 sends the findings back to Claude so it fixes them immediately.
import fs from 'node:fs';
import path from 'node:path';
import { checkFile } from '../../tools/rules.mjs';

const input = JSON.parse(fs.readFileSync(0, 'utf8') || '{}');
const file = input.tool_response?.filePath ?? input.tool_input?.file_path;
const root = path.resolve(process.env.CLAUDE_PROJECT_DIR ?? process.cwd());

if (file && fs.existsSync(file)) {
  const rel = path.relative(root, path.resolve(file)).split(path.sep).join('/');
  if (rel.startsWith('src/')) {
    const findings = checkFile(rel, fs.readFileSync(file, 'utf8'));
    if (findings.length > 0) {
      console.error(`Project rules violated (see CLAUDE.md):\n${findings.map((f) => ` - ${f}`).join('\n')}`);
      process.exit(2);
    }
  }
}
