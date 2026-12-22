// Finds "invisible walls": colliders (smaller than 4 m across, so not room walls) where a grid of sample points inside the
// box mostly touches no visible mesh. Run with the furnish pass unmerged (?nobake) so each piece has its own bounds.
// Usage: node ghostcols.mjs [minCover=0.6]
import { launch } from './lib.mjs';
const MIN = +(process.argv[2] || 0.6);
const T = await launch({ url: 'http://localhost:5173/?scene=1&nobake' }); const p = T.page;
await T.go(); await p.locator('#btnStart').click(); await T.sleep(4000);
const out = await p.evaluate(([MIN, process_only]) => {
  const G = window.G, THREE = G.THREE; const res = [];
  for (const n of ['ground', 'admin', 'medical', 'archive', 'child', 'hall']) { try { G.world.ensure(n); } catch (e) {} }
  for (const [an, a] of Object.entries(G.world.areas)) {
    const vis = a.group.visible; a.group.visible = true; a.group.updateMatrixWorld(true);
    const boxes = []; const tmp = new THREE.Box3();
    a.group.traverse((o) => { if (!o.isMesh || o.isInstancedMesh) return; for (let q = o; q; q = q.parent) if (q.visible === false) return; tmp.setFromObject(o); if (tmp.isEmpty()) return; const s = tmp.getSize(new THREE.Vector3()); if (s.x > 6 || s.z > 6) return; boxes.push(tmp.clone().expandByScalar(0.08)); });
    for (const c of a.cols) {
      if (c.enabled === false || (process_only && c.tag !== 'furnish')) continue; const w = c.maxX - c.minX, d = c.maxZ - c.minZ, h = c.maxY - c.minY; if (w > 4 || d > 4 || w < 0.08 || d < 0.08 || h < 0.1) continue;
      let hit = 0, tot = 0; const v = new THREE.Vector3();
      for (let i = 0; i < 5; i++) for (let k = 0; k < 5; k++) { tot++; let any = false; for (let fy = 0.05; fy < 1 && !any; fy += 0.15) { v.set(c.minX + w * (i + 0.5) / 5, c.minY + h * fy, c.minZ + d * (k + 0.5) / 5); any = boxes.some((b) => b.containsPoint(v)); } if (any) hit++; }
      const cover = hit / tot; if (cover < MIN) { const q = a.origin; res.push(`${an.padEnd(8)} cover ${(cover * 100).toFixed(0).padStart(3)}%  x ${(c.minX - q.x).toFixed(2)}..${(c.maxX - q.x).toFixed(2)}  z ${(c.minZ - q.z).toFixed(2)}..${(c.maxZ - q.z).toFixed(2)}  h ${h.toFixed(2)}${c.tag ? ' [' + c.tag + ']' : ''}`); }
    }
    a.group.visible = vis;
  }
  return res;
}, [MIN, process.argv[3] !== 'all']);
console.log(out.join('\n')); console.log('suspect colliders:', out.length);
await T.browser.close();
