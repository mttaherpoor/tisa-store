import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { createServer } from 'vite';

const directory = new URL('../dist/', import.meta.url);
const manifest = JSON.parse(await readFile(new URL('.vite/manifest.json', directory), 'utf8'));
const homepageDirectory = new URL('homepages/', directory);
await mkdir(homepageDirectory, { recursive: true });

const server = await createServer({
  appType: 'custom',
  server: { middlewareMode: true, hmr: false, ws: false, watch: null },
  optimizeDeps: { noDiscovery: true, include: [] },
});
try {
  const { renderHomeDocument } = await server.ssrLoadModule('/src/app/HomeDocument.tsx');
  for (const locale of ['en', 'fa']) {
    const markup = renderHomeDocument(locale, manifest['src/main.tsx']);
    await writeFile(new URL(`${locale}.html`, homepageDirectory), `<!DOCTYPE html>\n${markup}`);
  }
} finally {
  await server.close();
}
