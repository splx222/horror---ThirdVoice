// receives the frames that tools/film.js films in the browser and writes them to src/world/film/ (only on this computer)
import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path'; import { fileURLToPath } from 'node:url';
const dir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../src/world/film'); fs.mkdirSync(dir, { recursive: true });
http.createServer((q, r) => {
  r.setHeader('Access-Control-Allow-Origin', '*'); r.setHeader('Access-Control-Allow-Headers', '*'); if (q.method !== 'POST') return r.end();
  const name = path.basename(decodeURIComponent(q.url)); if (!/^[a-z0-9-]+\.(webp|jpg|json)$/.test(name)) { r.statusCode = 400; return r.end(); }
  const b = []; q.on('data', (d) => b.push(d)); q.on('end', () => { fs.writeFileSync(path.join(dir, name), Buffer.concat(b)); console.log(name, Buffer.concat(b).length); r.end('ok'); });
}).listen(5199, '127.0.0.1', () => console.log('film server on 5199'));
