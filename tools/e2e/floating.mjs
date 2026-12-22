// Finds props that float: an object whose bounding box touches no floor, no collision box (walls, furniture) and no other
// object within TOL. Usage: node floating.mjs [tol=0.03]. Writes shots/floating.json.
import { launch } from './lib.mjs';
import fs from 'node:fs';
const TOL = +(process.argv[2] || 0.03);
const T = await launch({ url: 'http://localhost:5173/?scene=1' + (process.argv[3] === 'furnish' ? '&nobake' : '') }); const p = T.page;
await T.go(); await p.locator('#btnStart').click(); await T.sleep(5000);
const res = await p.evaluate((TOL) => {
  const G = window.G, THREE = G.THREE;
  for (const n of ['ground', 'admin', 'medical', 'archive', 'child', 'hall']) { try { G.world.ensure(n); } catch (e) {} }
  const out = [];
  for (const [an, a] of Object.entries(G.world.areas)) {
    const vis = a.group.visible; a.group.visible = true; a.group.updateMatrixWorld(true);
    const cands = [...a.group.children, ...a.group.children.filter((o) => o.name === 'furnish').flatMap((o) => o.children)].filter((o) => o.name !== 'furnish').filter((o) => !o.isLight && !o.userData.baked && o.visible !== false && !(o.isMesh && o.userData.bake));
    const leaf = []; // [box, owner]
    const wvis = (o) => { for (let q = o; q && q !== a.group; q = q.parent) if (q.visible === false) return false; return true; };
    for (const c of a.group.children.flatMap((o) => (o.name === 'furnish' ? o.children : [o]))) c.traverse((o) => { if (o.isMesh && wvis(o) && !o.userData.baked) { const b = new THREE.Box3().setFromObject(o); if (!b.isEmpty()) leaf.push([b, c]); } });
    const boxes = a.cols.filter((c) => c.enabled !== false).map((c) => new THREE.Box3(new THREE.Vector3(c.minX, c.minY, c.minZ), new THREE.Vector3(c.maxX, c.maxY, c.maxZ)));
    const floors = a.floors.map((f) => new THREE.Box3(new THREE.Vector3(f.minX, f.y - 0.05, f.minZ), new THREE.Vector3(f.maxX, f.y, f.maxZ)));
    // baked architecture: test against its triangles' boxes only near the candidate (cheap enough per area)
    const tri = []; a.group.traverse((o) => { if (!o.isMesh || !o.userData.baked) return; const g = o.geometry, pos = g.attributes.position, idx = g.index, n = idx ? idx.count : pos.count, v = new THREE.Vector3();
      for (let i = 0; i < n; i += 3) { const b = new THREE.Box3(), P = []; for (let k = 0; k < 3; k++) { v.fromBufferAttribute(pos, idx ? idx.getX(i + k) : i + k).applyMatrix4(o.matrixWorld); b.expandByPoint(v); P.push(v.clone()); }
        const nn = new THREE.Vector3().subVectors(P[1], P[0]).cross(new THREE.Vector3().subVectors(P[2], P[0])); if (nn.lengthSq() < 1e-12) continue; nn.normalize(); b.n = nn; b.d = nn.dot(P[0]); tri.push(b); } });
    const triHit = (x, e) => { if (!x.intersectsBox(e)) return false; const c = e.getCenter(new THREE.Vector3()), h = e.getSize(new THREE.Vector3()).multiplyScalar(0.5); const r = h.x * Math.abs(x.n.x) + h.y * Math.abs(x.n.y) + h.z * Math.abs(x.n.z); return Math.abs(x.n.dot(c) - x.d) <= r; };
    for (const c of cands) {
      const b = new THREE.Box3().setFromObject(c); if (b.isEmpty()) continue; const sz = b.getSize(new THREE.Vector3()); if (Math.max(sz.x, sz.y, sz.z) > 6) continue;
      const e = b.clone().expandByScalar(TOL);
      let ok = floors.some((f) => f.intersectsBox(e)) || boxes.some((x) => x.intersectsBox(e)) || leaf.some(([x, o]) => o !== c && x.intersectsBox(e));
      if (!ok) ok = tri.some((x) => triHit(x, e));
      if (!ok) { const ctr = b.getCenter(new THREE.Vector3()); let what = c.name || ''; if (!what) { const it = a.inter.find((q) => q.obj === c || (q.obj && q.obj.parent === c)); if (it) what = 'interactive: ' + (typeof it.label === 'function' ? it.label() : it.label); }
        // nearest support below / beside
        let below = Infinity; for (const f of [...floors, ...boxes, ...tri]) { if (f.max.x > b.min.x && f.min.x < b.max.x && f.max.z > b.min.z && f.min.z < b.max.z && f.max.y <= b.min.y + 0.001) below = Math.min(below, b.min.y - f.max.y); }
        out.push({ area: an, what, type: c.type, children: c.children.length, at: [ctr.x, ctr.y, ctr.z].map((q) => +q.toFixed(2)), size: [sz.x, sz.y, sz.z].map((q) => +q.toFixed(2)), gapBelow: below === Infinity ? null : +below.toFixed(3) }); }
    }
    a.group.visible = vis;
  }
  return out;
}, TOL);
fs.writeFileSync('shots/floating.json', JSON.stringify(res, null, 1));
const snapped = await p.evaluate(() => Object.fromEntries(Object.entries(G.world.areas).map(([n, a]) => [n, a.snapped || []])));
for (const [n, l] of Object.entries(snapped)) if (l.length) console.log('snapped to wall in ' + n + ': ' + l.map((q) => q.join(' ')).join(' | '));
for (const r of res) console.log(`${r.area.padEnd(8)} ${String(r.what).slice(0, 40).padEnd(40)} ${r.type}(${r.children}) at ${r.at} size ${r.size} gapBelow ${r.gapBelow}`);
console.log('floating:', res.length);
await T.browser.close();
