// Triangle count per material in an area: node tris.mjs archive
import { launch } from './lib.mjs';
const T = await launch({ url: 'http://localhost:5173/?scene=1' }); const p = T.page;
await T.go(); await p.locator('#btnStart').click(); await T.sleep(3000);
for (const n of process.argv.slice(2)) {
  const r = await p.evaluate((n) => { G.story.go = () => {}; G.token++; const a = G.world.ensure(n); const m = {}; a.group.traverse((o) => { if (!o.isMesh) return; const g = o.geometry; const t = (g.index ? g.index.count : g.attributes.position.count) / 3; const k = (Array.isArray(o.material) ? 'multi' : (o.material.map && o.material.map.name) || o.material.name || o.material.type) + (o.castShadow ? ' [cast]' : ''); m[k] = (m[k] || 0) + t; }); return Object.entries(m).sort((x, y) => y[1] - x[1]).slice(0, 14).map(([k, v]) => k + ':' + Math.round(v)).join('  '); }, n);
  console.log(n, r);
}
await T.browser.close();
