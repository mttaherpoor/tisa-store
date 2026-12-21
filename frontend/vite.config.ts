import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

const stableEntry = process.env.VITE_STABLE_ENTRY === '1';

export default defineConfig({
  plugins: [react(), tailwindcss()],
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
