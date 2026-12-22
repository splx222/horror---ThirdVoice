// List meshes whose world bbox contains a point: node probe.mjs area x y z [tol]
import { launch } from './lib.mjs';
const [area, ...rest] = process.argv.slice(2); const pts = []; for (let i = 0; i + 2 < rest.length; i += 3) pts.push(rest.slice(i, i + 3).map(Number));
const T = await launch({ url: 'http://localhost:5173/?scene=1' }); const p = T.page;
await T.go(); await p.locator('#btnStart').click(); await T.sleep(2500);
const r = await p.evaluate(([area, pts]) => { G.story.go = () => {}; G.token++; globalThis.__noBake = true; const a = G.world.ensure(area); const THREE = G.THREE; const out = [];
  for (const pt of pts) { const v = new THREE.Vector3(...pt); const b = new THREE.Box3(); a.group.traverse((o) => { if (!o.isMesh) return; b.setFromObject(o); b.expandByScalar(0.01); if (!b.containsPoint(v)) return; const s = b.getSize(new THREE.Vector3()); if (s.x * s.y * s.z > 40) return; let path = []; for (let q = o; q && q !== a.group; q = q.parent) path.push(q.name || q.type); const m = Array.isArray(o.material) ? 'multi' : (o.material.map && o.material.map.name) || o.material.name || o.material.color?.getHexString(); out.push(pt.join(',') + '  ' + m + '  size ' + [s.x, s.y, s.z].map((x) => x.toFixed(2)).join('x') + '  ctr ' + b.getCenter(new THREE.Vector3()).toArray().map((x) => x.toFixed(2)).join(',') + '  ' + path.slice(0, 4).join('<')); }); }
  return out; }, [area, pts]);
console.log(r.join('\n'));
await T.browser.close();
