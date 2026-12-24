import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { createServer } from 'vite';

const siteUrl = process.env.STOREFRONT_SITE_URL;
if (siteUrl) {
  const parsed = new URL(siteUrl);
  if (!['http:', 'https:'].includes(parsed.protocol) || parsed.username || parsed.password || parsed.pathname !== '/' || parsed.search || parsed.hash) {
    throw new Error('STOREFRONT_SITE_URL must be an HTTP(S) origin without a path');
  }
}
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
    const markup = renderHomeDocument(locale, manifest['src/main.tsx'], siteUrl?.replace(/\/$/, ''));
    await writeFile(new URL(`${locale}.html`, homepageDirectory), `<!DOCTYPE html>\n${markup}`);
  }
} finally {
  await server.close();
}
