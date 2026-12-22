import fs from 'fs';
import { launch } from './lib.mjs';
const T = await launch({ url: 'http://localhost:5173/' }); const p = T.page;
await T.go();
const urls = await p.evaluate(async () => { const m = await import('/src/world/photo.js'); const out = {}; for (const k of ['mother', 'child']) { const g = m.photoMesh(k); out[k + '-front'] = g.children[0].material.map.image.toDataURL(); out[k + '-back'] = g.children[1].material.map.image.toDataURL(); } return out; });
for (const [k, u] of Object.entries(urls)) fs.writeFileSync('shots/tex-' + k + '.png', Buffer.from(u.split(',')[1], 'base64'));
console.log(Object.keys(urls).join(' '), T.errors.join('\n'));
await T.browser.close();
