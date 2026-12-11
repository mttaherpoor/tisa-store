import { readdir, readFile } from 'node:fs/promises';
import { gzipSync } from 'node:zlib';
const directory = new URL('../dist/', import.meta.url);
const files = await readdir(directory, { recursive: true });
let js = 0, css = 0;
for (const name of files) {
  if (!/\.(js|css)$/.test(name)) continue;
  const size = gzipSync(await readFile(new URL(name, directory))).byteLength;
  if (name.endsWith('.js')) js += size;
  else css += size;
}
const jsBudget = 140 * 1024;
// Account for the locally hosted IRANSansX font-face declarations.
const cssBudget = 7 * 1024;
console.log(`Budget: JavaScript ${js}/${jsBudget} bytes gzip; CSS ${css}/${cssBudget} bytes gzip`);
if (!js || js > jsBudget || css > cssBudget) throw new Error('Frontend performance budget exceeded');
