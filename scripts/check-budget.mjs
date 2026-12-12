// Performance budget on the production build (gzip). Run after `npm run build`.
// Initial = what index.html loads up front. Every lazy chunk (a module) has its own limit.
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';

// `engine` is the three.js chunk: it loads only for the 3D stage, after the first paint, and is
// precached by the PWA. Everything the first screen needs still fits in `initial`.
const BUDGET_KB = { initial: 30, lazyChunk: 26, css: 8, engine: 160 };
const dist = path.resolve('dist');
const gz = (file) => zlib.gzipSync(fs.readFileSync(file)).length / 1024;

const html = fs.readFileSync(path.join(dist, 'index.html'), 'utf8');
const initialJs = new Set([...html.matchAll(/(?:src|href)="\/(assets\/[^"]+\.js)"/g)].map((m) => m[1]));
const assetsDir = path.join(dist, 'assets');
const all = fs.readdirSync(assetsDir);

let failed = false;
const report = (label, kb, limit) => {
  const bad = kb > limit;
  failed ||= bad;
  console.log(`${bad ? 'FAIL' : 'ok  '} ${label}: ${kb.toFixed(1)} KB gz (limit ${limit})`);
};

report('initial JS', [...initialJs].reduce((s, f) => s + gz(path.join(dist, f)), 0), BUDGET_KB.initial);
for (const f of all.filter((f) => f.endsWith('.js') && !initialJs.has(`assets/${f}`))) {
  report(`lazy ${f}`, gz(path.join(assetsDir, f)), f.startsWith('three-') ? BUDGET_KB.engine : BUDGET_KB.lazyChunk);
}
for (const f of all.filter((f) => f.endsWith('.css'))) report(`css ${f}`, gz(path.join(assetsDir, f)), BUDGET_KB.css);

process.exit(failed ? 1 : 0);
