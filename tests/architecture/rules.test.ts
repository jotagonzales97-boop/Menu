import { describe, expect, it } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import { checkFile } from '../../tools/rules.mjs';
import { theme } from '../../src/config/theme/tokens';
import { themeToCss } from '../../src/config/theme/css';

const root = path.resolve(__dirname, '../..');

function walk(dir: string): string[] {
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap((e) => {
    const p = path.join(dir, e.name);
    return e.isDirectory() ? walk(p) : [p];
  });
}

const files = walk(path.join(root, 'src')).map((abs) => ({
  rel: path.relative(root, abs).split(path.sep).join('/'),
  text: fs.readFileSync(abs, 'utf8'),
}));

describe('layer and design rules (tools/rules.mjs)', () => {
  it('has no violations in src/', () => {
    const violations = files.flatMap((f) => checkFile(f.rel, f.text));
    expect(violations, violations.join('\n')).toEqual([]);
  });

  it('catches the violations it promises to catch', () => {
    const bad = (rel: string, text: string) => checkFile(rel, text).length;
    expect(bad('src/modules/menu/A.tsx', "import { x } from '@/data/menu/static-source';")).toBe(1);
    expect(bad('src/modules/menu/A.tsx', "import { x } from '@/modules/cafe/B';")).toBe(1);
    expect(bad('src/modules/menu/A.tsx', "import { x } from '@/app/router';")).toBe(1);
    expect(bad('src/modules/menu/A.tsx', "import { services } from '@/app/services';")).toBe(0);
    expect(bad('src/core/a.ts', "import { x } from 'preact';")).toBe(1);
    expect(bad('src/core/a.ts', 'const a = localStorage.getItem("x");')).toBe(1);
    expect(bad('src/modules/menu/a.css', '.a { color: #fff; }')).toBe(1);
    expect(bad('src/modules/menu/A.tsx', '<p>Hola mundo</p>')).toBeGreaterThan(0);
    expect(bad('src/modules/menu/A.tsx', '<img alt="Taza" />')).toBe(1);
    expect(bad('src/modules/menu/A.tsx', "import img from './x.svg';")).toBe(1);
    expect(bad('src/config/theme/tokens.ts', "export const c = '#fff';")).toBe(0);
  });
});

describe('design tokens', () => {
  const defined = new Set([...themeToCss(theme).matchAll(/--([a-z0-9-]+):/g)].map((m) => m[1]));

  it('every var(--x) used in src exists in the tokens', () => {
    const missing: string[] = [];
    for (const f of files) {
      if (!/\.(css|tsx?)$/.test(f.rel) || f.rel.startsWith('src/config/')) continue;
      for (const m of f.text.matchAll(/var\(--([a-z0-9-]+)/g)) {
        const name = m[1]!;
        if (!defined.has(name) && !name.startsWith('scene-')) missing.push(`${f.rel}: --${name}`);
      }
    }
    expect(missing).toEqual([]);
  });
});

describe('module registry', () => {
  const registry = fs.readFileSync(path.join(root, 'src/app/modules.ts'), 'utf8');
  const folders = fs
    .readdirSync(path.join(root, 'src/modules'), { withFileTypes: true })
    .filter((e) => e.isDirectory())
    .map((e) => e.name);

  it('lists every folder of src/modules exactly once, with a default export', () => {
    for (const id of folders) {
      expect(registry.match(new RegExp(`id: '${id}'`, 'g'))?.length, `module "${id}" not registered`).toBe(1);
      const index = fs.readFileSync(path.join(root, `src/modules/${id}/index.ts`), 'utf8');
      expect(index, `src/modules/${id}/index.ts needs a default export`).toMatch(/\bdefault\b/);
    }
  });

  it('does not register modules that do not exist', () => {
    const ids = [...registry.matchAll(/id: '([^']+)'/g)].map((m) => m[1]);
    expect(ids.sort()).toEqual([...folders].sort());
  });
});
