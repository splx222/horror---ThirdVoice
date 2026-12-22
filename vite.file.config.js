// Second build: one classic (non-module) script, standalone/game.js, so index.html works when double-clicked (file://).
// Chrome refuses <script type="module"> and fetch() on file:// pages; classic scripts and embedded data still work.
import { defineConfig } from 'vite';
import audioFiles from './tools/vite-audio-files.mjs';
export default defineConfig({
  plugins: [audioFiles()],
  assetsInclude: ['**/*.glb'], // Elizabeth's model is imported as a data URL (?inline)
  publicDir: false,
  build: {
    target: 'es2020', outDir: 'standalone', emptyOutDir: true, chunkSizeWarningLimit: 4000, copyPublicDir: false,
    lib: { entry: 'src/main.js', formats: ['iife'], name: 'ThirdVoice', fileName: () => 'game.js' },
  },
});
