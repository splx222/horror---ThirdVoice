// Second build: one classic (non-module) script, standalone/game.js, so index.html works when double-clicked (file://).
// Chrome refuses <script type="module"> and fetch() on file:// pages; classic scripts and embedded data still work.
import { defineConfig } from 'vite';
import audioFiles from './tools/vite-audio-files.mjs';
export default defineConfig({
  plugins: [audioFiles()],
  assetsInclude: ['**/*.glb'], // the character models are imported as data URLs (?inline)
  publicDir: false,
  build: {
    target: 'es2020', outDir: 'standalone', emptyOutDir: true, chunkSizeWarningLimit: 4000, copyPublicDir: false,
    lib: { entry: 'src/main.js', formats: ['iife'], name: 'ThirdVoice', fileName: () => 'game.js' },
  },
});
