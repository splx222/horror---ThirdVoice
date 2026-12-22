// Vite plugin: `import AUDIO_FILES from 'virtual:audio-files'` gives the list of audio files in public/assets/audio
// (e.g. 'voice/PRO_01.wav', 'sfx/rain.mp3'), so the game knows what exists without probing URLs.
// In dev, adding or removing a file there reloads the page with the new list.
import fs from 'node:fs';
import path from 'node:path';

const ID = 'virtual:audio-files', RID = '\0' + ID;
export function listAudio(root) {
  const base = path.join(root, 'public/assets/audio'), out = [];
  const walk = (d) => { if (!fs.existsSync(d)) return; for (const e of fs.readdirSync(d, { withFileTypes: true })) { const p = path.join(d, e.name); if (e.isDirectory()) walk(p); else if (/\.(wav|mp3|ogg)$/i.test(e.name)) out.push(path.relative(base, p).split(path.sep).join('/')); } };
  walk(base); return out.sort();
}
export default function audioFiles() {
  let root = process.cwd();
  return {
    name: 'audio-files',
    configResolved(c) { root = c.root; },
    resolveId(id) { return id === ID ? RID : null; },
    load(id) { return id === RID ? `export default ${JSON.stringify(listAudio(root))};` : null; },
    configureServer(server) {
      const dir = path.join(root, 'public/assets/audio');
      server.watcher.add(dir);
      const onChange = (f) => { if (!path.resolve(f).startsWith(path.resolve(dir))) return; const m = server.moduleGraph.getModuleById(RID); if (m) server.moduleGraph.invalidateModule(m); server.ws.send({ type: 'full-reload' }); };
      server.watcher.on('add', onChange); server.watcher.on('unlink', onChange);
    },
  };
}
