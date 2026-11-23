import { readdir, readFile } from 'node:fs/promises';
import { gzipSync } from 'node:zlib';
const directory = new URL('../../backend/static/home/assets/', import.meta.url);
const files = await readdir(directory);
let js = 0, css = 0;
for (const name of files) {
  if (!/\.(js|css)$/.test(name)) continue;
  const size = gzipSync(await readFile(new URL(name, directory))).byteLength;
  if (name.endsWith('.js')) js += size;
  else css += size;
}
console.log(`Budget: JavaScript ${js}/143360 bytes gzip; CSS ${css}/6144 bytes gzip`);
if (!js || js > 140 * 1024 || css > 6 * 1024) throw new Error('Frontend performance budget exceeded');
