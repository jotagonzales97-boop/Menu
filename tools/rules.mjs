// Architecture + design rules, shared by tests/architecture and the Claude edit hook.
// One source of truth: change a rule here and both enforce it.
import path from 'node:path';

const norm = (p) => p.split(path.sep).join('/');

/** "src/modules/menu/x.ts" -> "modules:menu"; "src/app/services.ts" -> "app/services". */
export function layerOf(rel) {
  const parts = norm(rel).split('/');
  if (parts[0] !== 'src') return null;
  const top = parts.length === 2 ? 'entry' : (parts[1] ?? '');
  if (top === 'modules') return `modules:${parts[2]}`;
  if (top === 'app' && /^services(\.|$)/.test(parts[2] ?? '')) return 'app/services';
  return top;
}

/** Which layers a layer may import from (besides itself). */
const ALLOWED = {
  core: [],
  config: ['assets'],
  data: ['core', 'config'],
  shared: ['core', 'config'],
  app: ['core', 'config', 'shared', 'data', 'modules', 'content'],
  modules: ['core', 'config', 'shared', 'app/services'],
  entry: ['app', 'shared', 'config', 'core'],
};

/** npm packages a layer may use. core/config/data stay framework-free. */
const EXTERNAL_OK = { shared: true, app: true, modules: true, entry: true };

/** Blank out comments but keep line numbers, so findings point at the right line. */
function stripComments(text) {
  return text
    .replace(/\/\*[\s\S]*?\*\//g, (m) => m.replace(/[^\n]/g, ' '))
    .replace(/^\s*\/\/.*$/gm, '');
}

function importsOf(code) {
  const out = [];
  const re = /(?:import|export)\s+(?:[^'";]*?\s+from\s+)?['"]([^'"]+)['"]|import\(\s*['"]([^'"]+)['"]\s*\)/g;
  for (const m of code.matchAll(re)) out.push(m[1] ?? m[2]);
  return out;
}

function resolveTarget(fromRel, spec) {
  if (spec.startsWith('@/')) return `src/${spec.slice(2)}`;
  if (spec.startsWith('.')) return norm(path.posix.normalize(path.posix.join(path.posix.dirname(norm(fromRel)), spec)));
  return null; // npm package
}

const lineOf = (text, index) => text.slice(0, index).split('\n').length;

/** Returns violation messages for one file. `rel` is the path from the project root. */
export function checkFile(rel, text) {
  const file = norm(rel);
  const out = [];
  const layer = layerOf(file);
  if (!layer || !/\.(ts|tsx|css)$/.test(file)) return out;
  const top = layer.split(':')[0].split('/')[0];
  const code = stripComments(text);
  const add = (line, msg) => out.push(`${file}:${line} ${msg}`);

  // ---- 1. Layer boundaries (ts/tsx only)
  if (/\.tsx?$/.test(file)) {
    for (const spec of importsOf(code)) {
      const target = resolveTarget(file, spec);
      if (target === null) {
        if (!EXTERNAL_OK[top] && !/^(vite|vitest)/.test(spec)) {
          add(1, `imports package "${spec}": ${top}/ must stay framework-free`);
        }
        continue;
      }
      if (/\.(png|jpe?g|webp|avif|svg|woff2?)$/.test(target) && top !== 'config') {
        add(1, `imports asset "${spec}": declare it in src/config/assets.ts`);
        continue;
      }
      const tLayer = layerOf(target);
      if (!tLayer || tLayer === layer) continue;
      const tTop = tLayer.split(':')[0];
      if (layer.startsWith('modules:') && tTop === 'modules') {
        add(1, `module "${layer.split(':')[1]}" imports another module (${spec}); share code through src/shared`);
        continue;
      }
      if (top === 'modules' && target.startsWith('src/app/') && tLayer !== 'app/services') {
        add(1, `modules may only use src/app/services (imports ${spec})`);
        continue;
      }
      const ok = ALLOWED[top] ?? [];
      if (tTop === top) continue;
      if (!ok.includes(tTop) && !ok.includes(tLayer)) {
        add(1, `${top}/ must not import from ${tTop}/ (${spec})`);
      }
    }
  }

  // ---- 2. core is pure: no browser globals
  if (top === 'core') {
    for (const m of code.matchAll(/\b(window|document|localStorage|sessionStorage|navigator|location|history|fetch)\b/g)) {
      add(lineOf(code, m.index), `core/ must be pure; "${m[1]}" is a browser API (use a contract in data/)`);
    }
  }

  // ---- 3. Hardcoded design values and text belong to src/config (and src/content)
  const free = top === 'config' || top === 'content' || top === 'assets';
  if (!free) {
    const rules = [
      [/#[0-9a-fA-F]{3,8}\b/g, 'hardcoded hex color: use a token var(--color-...)'],
      [/\b(rgb|rgba|hsl|hsla)\(/g, 'hardcoded color function: use a token var(--color-...)'],
      [/['"`]https?:\/\//g, 'hardcoded URL: use src/config'],
      [/['"`]\/?(src\/)?assets\//g, 'hardcoded asset path: use src/config/assets.ts'],
      [/\b(alt|title|aria-label|placeholder)\s*=\s*"[^"{]*[A-Za-zÀ-ÿ]/g, 'hardcoded text attribute: use S from src/config/strings'],
    ];
    if (/\.tsx$/.test(file)) {
      rules.push([/<[A-Za-z][^<>]*>\s*[^<>{}\s][^<>{}]*[A-Za-zÀ-ÿ¿¡][^<>{}]*<\//g, 'hardcoded text in JSX: use S from src/config/strings']);
    }
    for (const [re, msg] of rules) {
      for (const m of code.matchAll(re)) add(lineOf(code, m.index), msg);
    }
    // Spanish characters outside config/content: code and comments are English.
    for (const m of text.matchAll(/[áéíóúñÁÉÍÓÚÑ¿¡]/g)) {
      add(lineOf(text, m.index), 'Spanish text outside src/config/strings or src/content');
    }
  }
  return out;
}
