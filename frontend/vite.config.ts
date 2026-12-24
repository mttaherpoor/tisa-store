import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import { readdirSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';

const stableEntry = process.env.VITE_STABLE_ENTRY === '1';

export default defineConfig({
  plugins: [react(), tailwindcss(), {
    name: 'country-flags',
    generateBundle() {
      const directory = resolve('node_modules/flag-icons/flags/4x3');
      for (const file of readdirSync(directory)) {
        if (file.endsWith('.svg')) this.emitFile({ type: 'asset', fileName: `flags/${file}`, source: readFileSync(resolve(directory, file)) });
      }
    },
  }],
  base: '/static/home/',
  build: {
    target: 'es2022',
    outDir: 'dist',
    manifest: true,
    rollupOptions: {
      input: 'src/main.tsx',
      output: stableEntry ? {
        entryFileNames: 'entry.js',
        assetFileNames: asset => asset.names.some(name => name.endsWith('.css'))
          ? 'entry.css'
          : 'assets/[name]-[hash][extname]',
      } : undefined,
    },
  },
});
