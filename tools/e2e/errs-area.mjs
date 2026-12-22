// Build areas and report errors + timings: node errs-area.mjs admin medical
import { launch } from './lib.mjs';
const names = process.argv.slice(2);
const T = await launch({ url: 'http://localhost:5173/?scene=1' }); const p = T.page;
await T.go(); await p.locator('#btnStart').click(); await T.sleep(3000);
for (const n of names) {
  const r = await p.evaluate((n) => { try { G.story.go = () => {}; G.token++; const W = G.world; const t0 = performance.now(); const a = W.ensure(n); const t1 = performance.now(); let tris = 0, meshes = 0; a.group.traverse((o) => { if (o.isMesh) { meshes++; const g = o.geometry; tris += (g.index ? g.index.count : g.attributes.position.count) / 3; } }); return { ok: true, ms: Math.round(t1 - t0), meshes, tris: Math.round(tris), cols: a.cols ? a.cols.length : -1, lamps: a.lamps.length, inter: a.inters ? a.inters.length : -1 }; } catch (e) { return { ok: false, err: String(e && e.stack || e).slice(0, 900) }; } }, n);
  console.log(n, JSON.stringify(r));
}
console.log('errors:', [...new Set(T.errors)].slice(0, 12).join('\n'));
await T.browser.close();
