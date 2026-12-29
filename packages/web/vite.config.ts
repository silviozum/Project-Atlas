import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

export default defineConfig({
  plugins: [react()],
  server: { proxy: { '/api': 'http://127.0.0.1:4600' } },
  // ELK alone is over 1 MB; it is loaded on demand in its own chunk.
  build: { chunkSizeWarningLimit: 2000 },
});
