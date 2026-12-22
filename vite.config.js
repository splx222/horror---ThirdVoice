import { defineConfig } from 'vite';
import audioFiles from './tools/vite-audio-files.mjs';
export default defineConfig({
  plugins: [audioFiles()],
  assetsInclude: ['**/*.glb'], // Elizabeth's model is imported as a data URL (?inline)
  server: { host: '127.0.0.1', port: 5173 },
  build: { target: 'es2020', chunkSizeWarningLimit: 2000 },
});
