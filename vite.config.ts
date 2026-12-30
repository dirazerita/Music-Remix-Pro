import { defineConfig } from 'vite'; import react from '@vitejs/plugin-react'; import path from 'node:path';
export default defineConfig({
  base: '/', plugins: [react()], publicDir: 'public',
  build: { outDir: 'dist', target: 'chrome140', chunkSizeWarningLimit: 3000, rollupOptions: { input: { index: path.resolve('index.html'), render: path.resolve('render.html') }, external: ['node:child_process', 'node:fs'] } },
});
