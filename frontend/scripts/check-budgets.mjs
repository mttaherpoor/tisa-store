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
// Includes country calling-code metadata for the login country picker.
const jsBudget = 170 * 1024;
// Includes the Tailwind reset and the storefront component styles.
const cssBudget = 14 * 1024;
console.log(`Budget: JavaScript ${js}/${jsBudget} bytes gzip; CSS ${css}/${cssBudget} bytes gzip`);
if (!js || js > jsBudget || css > cssBudget) throw new Error('Frontend performance budget exceeded');
