import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
export default defineConfig({
  plugins: [react(), tailwindcss()],
  base: '/static/home/',
  build: { outDir: '../backend/static/home', emptyOutDir: true, manifest: true, rollupOptions: { input: 'src/main.tsx' } },
});
