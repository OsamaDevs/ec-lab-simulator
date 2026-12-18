// Usage: node scripts/compare.mjs [--exact] [--json out.json]
import { build } from 'esbuild';
import { pathToFileURL } from 'node:url';
import path from 'node:path';
import os from 'node:os';
import fs from 'node:fs';

import { fileURLToPath } from 'node:url';
const here = path.dirname(fileURLToPath(import.meta.url));
const out = path.join(os.tmpdir(), `compare-${process.pid}.mjs`);
await build({ entryPoints: [path.join(here, 'compare-entry.js')], bundle: true, format: 'esm', platform: 'node', outfile: out, jsx: 'automatic', loader: { '.jsx': 'jsx' }, logLevel: 'error' });
const { runAll } = await import(pathToFileURL(out).href);
const exact = process.argv.includes('--exact');
const rows = runAll({ noError: exact });
const ji = process.argv.indexOf('--json');
if (ji > 0) fs.writeFileSync(process.argv[ji + 1], JSON.stringify(rows, null, 1));
for (const r of rows) {
  const d = r.diff == null ? 'n/a' : `${r.diff >= 0 ? '+' : ''}${r.diff.toFixed(1)}%`;
  console.log(`E${r.exp} S${r.step} ${r.title ?? r.meter} ${r.setting} | ${r.mine} | ${r.engine} | ${d}${Math.abs(r.diff) > 5 ? '  <<<' : ''} ${r.warnings}`);
}
const big = rows.filter((r) => r.diff == null || Math.abs(r.diff) > 5);
console.log(`\n${rows.length} readings, ${big.length} over 5 %`);
fs.rmSync(out);
