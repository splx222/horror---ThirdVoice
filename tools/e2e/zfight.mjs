// Finds surfaces that overlap (same facing direction, < TOL apart, overlapping extents): candidates for z-fighting.
// Usage: node zfight.mjs [tol=0.02]   (dev server must run). Writes shots/zfight.json and prints a summary.
import { launch } from './lib.mjs';
import fs from 'node:fs';
const TOL = +(process.argv[2] || 0.02); const VIS = !process.argv.includes('--all'); const ONLY = process.argv.slice(3).filter((x) => !x.startsWith('--'));
const T = await launch({ url: 'http://localhost:5173/?scene=1' }); const p = T.page;
await T.go(); await p.locator('#btnStart').click(); await T.sleep(5000);
const res = await p.evaluate(([TOL, VIS, ONLY]) => {
  const G = window.G, THREE = G.THREE || null;
  for (const n of ['ground', 'admin', 'medical', 'archive', 'child', 'hall']) { try { G.world.ensure(n); } catch (e) {} }
  const out = [];
  const triOverlap = (P, Q) => { // separating axis test for two 2D triangles
    for (const T of [P, Q]) for (let i = 0; i < 3; i++) {
      const a = T[i], b = T[(i + 1) % 3], nx = b[1] - a[1], ny = a[0] - b[0];
      let pmin = Infinity, pmax = -Infinity, qmin = Infinity, qmax = -Infinity;
      for (const p of P) { const d = p[0] * nx + p[1] * ny; pmin = Math.min(pmin, d); pmax = Math.max(pmax, d); }
      for (const q of Q) { const d = q[0] * nx + q[1] * ny; qmin = Math.min(qmin, d); qmax = Math.max(qmax, d); }
      if (pmax <= qmin || qmax <= pmin) return false;
    }
    return true;
  };
  const scan = (root, label) => {
    const tris = []; root.updateMatrixWorld(true);
    root.traverse((o) => {
      if (!o.isMesh || !o.geometry || !o.geometry.attributes.position) return;
      let vis = true; for (let q = o; q; q = q.parent) if (q.visible === false && q !== root) { vis = false; break; }
      if (!vis) return;
      const mats = Array.isArray(o.material) ? o.material : [o.material];
      const g = o.geometry, pos = g.attributes.position, idx = g.index, e = o.matrixWorld.elements;
      const det = e[0] * (e[5] * e[10] - e[6] * e[9]) - e[4] * (e[1] * e[10] - e[2] * e[9]) + e[8] * (e[1] * e[6] - e[2] * e[5]);
      const groups = g.groups.length ? g.groups : [{ start: 0, count: idx ? idx.count : pos.count, materialIndex: 0 }];
      for (const gr of groups) {
        const m = mats[gr.materialIndex] || mats[0]; if (!m || m.visible === false) continue;
        if (m.transparent && m.depthWrite === false) continue; // decals: no depth write, cannot fight
        const lay = m.polygonOffset ? m.polygonOffsetUnits * 1000 + m.polygonOffsetFactor : 0;
        const name = (m.userData && m.userData.name) || m.type;
        for (let i = gr.start; i < gr.start + gr.count; i += 3) {
          const v = [0, 1, 2].map((k) => { const j = idx ? idx.getX(i + k) : i + k; const x = pos.getX(j), y = pos.getY(j), z = pos.getZ(j);
            return [e[0] * x + e[4] * y + e[8] * z + e[12], e[1] * x + e[5] * y + e[9] * z + e[13], e[2] * x + e[6] * y + e[10] * z + e[14]]; });
          const a = [v[1][0] - v[0][0], v[1][1] - v[0][1], v[1][2] - v[0][2]], b = [v[2][0] - v[0][0], v[2][1] - v[0][1], v[2][2] - v[0][2]];
          let n = [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]; const L = Math.hypot(...n); if (L < 1e-6) continue; const flip = (det < 0 ? -1 : 1) * (m.side === 1 ? -1 : 1); n = n.map((c) => (c / L) * flip); // the side that is actually drawn
          const ax = Math.abs(n[0]) > 0.995 ? 0 : Math.abs(n[1]) > 0.995 ? 1 : Math.abs(n[2]) > 0.995 ? 2 : -1; if (ax < 0) continue; // axis-aligned faces only
          const s = Math.sign(n[ax]); const d = v[0][ax]; const u = (ax + 1) % 3, w = (ax + 2) % 3;
          const box = [Math.min(v[0][u], v[1][u], v[2][u]), Math.max(v[0][u], v[1][u], v[2][u]), Math.min(v[0][w], v[1][w], v[2][w]), Math.max(v[0][w], v[1][w], v[2][w])];
          const c0 = [(v[0][u] + v[1][u] + v[2][u]) / 3, (v[0][w] + v[1][w] + v[2][w]) / 3];
          const t2 = v.map((q) => [c0[0] + (q[u] - c0[0]) * 0.96, c0[1] + (q[w] - c0[1]) * 0.96]); // shrunk 4%: triangles that only share an edge do not count
          tris.push({ t2, tf: v.map((q) => [q[u], q[w]]), key: ax * 2 + (s > 0 ? 1 : 0), d, box, name, lay, obj: o.name || o.parent?.name || '', area2: (L / 2) });
        }
      }
    });
    const buckets = {}; for (const t of tris) (buckets[t.key] ||= []).push(t);
    const hits = new Map();
    // a face pressed against an opposite-facing face in the same plane (a board's back on a wall, the end of a wall piece
    // against the next wall) can never be seen: such pairs are not z-fighting
    const inTri = (p, t) => { const s = (a, b, c) => (a[0] - c[0]) * (b[1] - c[1]) - (b[0] - c[0]) * (a[1] - c[1]); const d1 = s(p, t[0], t[1]), d2 = s(p, t[1], t[2]), d3 = s(p, t[2], t[0]); const neg = d1 < -1e-9 || d2 < -1e-9 || d3 < -1e-9, pos = d1 > 1e-9 || d2 > 1e-9 || d3 > 1e-9; return !(neg && pos); };
    const covered = (k, d, pt) => { const arr = buckets[k ^ 1]; if (!arr) return false; let lo = 0, hi = arr.length; while (lo < hi) { const m = (lo + hi) >> 1; if (arr[m].d < d - 0.002) lo = m + 1; else hi = m; } for (let i = lo; i < arr.length && arr[i].d <= d + 0.002; i++) if (inTri(pt, arr[i].tf)) return true; return false; };
    for (const arr of Object.values(buckets)) arr.sort((x, y) => x.d - y.d);
    for (const [k, arr] of Object.entries(buckets)) {
      arr.sort((x, y) => x.d - y.d);
      for (let i = 0; i < arr.length; i++) for (let j = i + 1; j < arr.length && arr[j].d - arr[i].d < TOL; j++) {
        const A = arr[i], B = arr[j]; if (A.lay !== B.lay) continue; // different depth layers: the offset settles it
        const ou = Math.min(A.box[1], B.box[1]) - Math.max(A.box[0], B.box[0]), ow = Math.min(A.box[3], B.box[3]) - Math.max(A.box[2], B.box[2]);
        if (ou < 0.01 || ow < 0.01) continue;
        if (!triOverlap(A.t2, B.t2)) continue;
        const ax = Math.floor(+k / 2); const cu = (Math.max(A.box[0], B.box[0]) + Math.min(A.box[1], B.box[1])) / 2, cw = (Math.max(A.box[2], B.box[2]) + Math.min(A.box[3], B.box[3])) / 2;
        if (VIS && (covered(+k, A.d, [cu, cw]) || covered(+k, B.d, [cu, cw]))) continue;
        const c = [0, 0, 0]; c[ax] = A.d; c[(ax + 1) % 3] = cu; c[(ax + 2) % 3] = cw;
        const key = [label, k, A.name, B.name, Math.round(c[0] * 2) / 2, Math.round(c[1] * 2) / 2, Math.round(c[2] * 2) / 2].join('|');
        const prev = hits.get(key); const area = ou * ow;
        if (prev) prev.area += area; else hits.set(key, { label, face: ['-x', '+x', '-y', '+y', '-z', '+z'][+k], gap: +(B.d - A.d).toFixed(4), a: A.name, b: B.name, ao: A.obj, bo: B.obj, at: c.map((q) => +q.toFixed(2)), area });
      }
    }
    out.push(...hits.values());
  };
  for (const [n, a] of Object.entries(G.world.areas)) { if (ONLY.length && !ONLY.includes(n)) continue; const vis = a.group.visible; a.group.visible = true; scan(a.group, n); a.group.visible = vis; }
  return out;
}, [TOL, VIS, ONLY]);
res.sort((a, b) => b.area - a.area);
fs.writeFileSync('shots/zfight.json', JSON.stringify(res, null, 1));
const byPair = {}; for (const r of res) { const k = `${r.label} ${r.a} / ${r.b} gap ${r.gap}`; (byPair[k] ||= { n: 0, area: 0, at: r.at, face: r.face }); byPair[k].n++; byPair[k].area += r.area; }
const top = Object.entries(byPair).sort((a, b) => b[1].area - a[1].area).slice(0, 70);
for (const [k, v] of top) console.log(`${v.area.toFixed(2).padStart(7)} m²  x${String(v.n).padEnd(4)} ${v.face}  ${k}   e.g. @${v.at}`);
console.log('total overlap clusters:', res.length);
await T.browser.close();
