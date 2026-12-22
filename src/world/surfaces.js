// Free spots on furniture tops (desks, tables, counters, shelves, cabinets, beds), for things that are put down there or
// fall off them. Candidates come from the colliders; each spot is then checked with rays against what is really drawn
// there, so nothing is put inside another object, under a shelf it does not fit under, or in the air.
// The rays are straight up or down and tested only against the triangles around each furniture top (trisIn), spread over
// frames, so working a room out never costs the player a frame.
import * as THREE from 'three';

const SPH = new THREE.Sphere();
const SKIP = new Set(['wall', 'door', 'filler', 'glass', 'locker', 'car', 'cabinDoor', 'rubble']);

const shown = (o, root) => { for (let q = o; q && q !== root; q = q.parent) if (!q.visible) return false; return true; };
// the drawn, solid meshes of root whose bounds reach into box {x0,z0,x1,z1} (world) between heights y0..y1
export function meshesIn(root, box, y0, y1, pad = 0.4) {
  const out = []; root.updateMatrixWorld(true);
  root.traverse((m) => {
    if (!m.isMesh || m.isSprite || m.userData.glass || !shown(m, root)) return;
    const ms = Array.isArray(m.material) ? m.material : [m.material]; if (ms.every((q) => q && q.transparent && q.opacity < 0.9)) return;
    const g = m.geometry; if (!g.boundingSphere) g.computeBoundingSphere(); SPH.copy(g.boundingSphere).applyMatrix4(m.matrixWorld);
    if (m.isInstancedMesh) { if (!m.boundingSphere) m.computeBoundingSphere(); SPH.copy(m.boundingSphere).applyMatrix4(m.matrixWorld); }
    const c = SPH.center, r = SPH.radius + pad;
    if (c.x + r < box.x0 || c.x - r > box.x1 || c.z + r < box.z0 || c.z - r > box.z1 || c.y + r < y0 || c.y - r > y1) return;
    out.push(m);
  });
  return out;
}
// the drawn triangles of those meshes that reach into each of the boxes {x0,x1,y0,y1,z0,z1} (world), one list per box.
// A generator (a slice of triangles, then yield): an area's walls and floors are merged into huge meshes, so testing each
// ray against whole meshes takes milliseconds; against these short lists it takes next to nothing.
export function* trisIn(meshes, boxes) {
  const out = boxes.map(() => []); let n = 0; const M = new THREE.Matrix4();
  const A = new THREE.Vector3(), B = new THREE.Vector3(), C = new THREE.Vector3(), S = new THREE.Sphere();
  for (const m of meshes) {
    const g = m.geometry, pos = g.attributes.position, idx = g.index, skin = m.isSkinnedMesh; if (!pos) continue;
    const total = idx ? idx.count : pos.count, from = Math.max(0, g.drawRange.start), to = Math.min(total, from + g.drawRange.count);
    const mats = Array.isArray(m.material) ? m.material : null, sideAt = (i) => { if (!mats) return m.material.side; for (const q of g.groups) if (i >= q.start && i < q.start + q.count) return mats[q.materialIndex]?.side ?? 0; return 0; };
    for (let k = 0, kn = m.isInstancedMesh ? m.count : 1; k < kn; k++) {
      if (m.isInstancedMesh) { m.getMatrixAt(k, M); M.premultiply(m.matrixWorld); } else M.copy(m.matrixWorld);
      S.copy(g.boundingSphere).applyMatrix4(M); if (skin) S.radius += 0.4;
      const c = S.center, r = S.radius, near = []; if (++n % 200 === 0) yield;
      boxes.forEach((q, j) => { if (c.x + r > q.x0 && c.x - r < q.x1 && c.z + r > q.z0 && c.z - r < q.z1 && c.y + r > q.y0 && c.y - r < q.y1) near.push(j); });
      if (!near.length) continue;
      const flip = M.determinant() < 0; let w = 0;
      for (let i = from; i + 2 < to; i += 3) {
        if ((w += skin ? 8 : 1) >= 1500) { w = 0; yield; }
        const ia = idx ? idx.getX(i) : i, ib = idx ? idx.getX(i + 1) : i + 1, ic = idx ? idx.getX(i + 2) : i + 2;
        if (skin) { m.getVertexPosition(ia, A); m.getVertexPosition(ib, B); m.getVertexPosition(ic, C); } else { A.fromBufferAttribute(pos, ia); B.fromBufferAttribute(pos, ib); C.fromBufferAttribute(pos, ic); }
        A.applyMatrix4(M); B.applyMatrix4(M); C.applyMatrix4(M);
        const x0 = Math.min(A.x, B.x, C.x), x1 = Math.max(A.x, B.x, C.x), y0 = Math.min(A.y, B.y, C.y), y1 = Math.max(A.y, B.y, C.y), z0 = Math.min(A.z, B.z, C.z), z1 = Math.max(A.z, B.z, C.z);
        let tri = null;
        for (const j of near) {
          const q = boxes[j]; if (x1 < q.x0 || x0 > q.x1 || z1 < q.z0 || z0 > q.z1 || y1 < q.y0 || y0 > q.y1) continue;
          if (tri === null) {
            const ux = B.x - A.x, uy = B.y - A.y, uz = B.z - A.z, vx = C.x - A.x, vy = C.y - A.y, vz = C.z - A.z, nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx, l = Math.hypot(nx, ny, nz);
            if (l < 1e-12 || Math.abs(ny) / l < 1e-4) { tri = false; break; } // upright (or empty): no ray straight up or down can hit it
            const side = sideAt(i), up = (ny / l) * (flip ? -1 : 1); // which way the drawn face looks
            tri = { ax: A.x, ay: A.y, az: A.z, ux, uy, uz, vx, vy, vz, d: ux * vz - uz * vx, x0, x1, z0, z1, up: side === THREE.BackSide ? -up : up, both: side === THREE.DoubleSide, obj: m };
          }
          out[j].push(tri);
        }
      }
    }
  }
  return out;
}
// height of triangle t over (x, z), or null when (x, z) is beside it
function heightOn(t, x, z) {
  if (x < t.x0 || x > t.x1 || z < t.z0 || z > t.z1) return null;
  const px = x - t.ax, pz = z - t.az, u = (px * t.vz - pz * t.vx) / t.d, v = (pz * t.ux - px * t.uz) / t.d;
  return u < -1e-6 || v < -1e-6 || u + v > 1 + 1e-6 ? null : t.ay + u * t.uy + v * t.vy;
}
// first drawn surface below (x, y0, z), down to y1: { y, up (normal.y), obj } or null (tris: a list from trisIn)
export function surfaceBelow(tris, x, y0, z, y1) {
  let best = null, by = y1; for (const t of tris) { if (!t.both && t.up <= 0) continue; const y = heightOn(t, x, z); if (y !== null && y <= y0 && y >= by) { by = y; best = t; } }
  return best && { y: by, up: best.up, obj: best.obj };
}
// nothing drawn within h above (x, y, z)
export function clearAbove(tris, x, y, z, h) { for (const t of tris) { if (!t.both && t.up >= 0) continue; const q = heightOn(t, x, z); if (q !== null && q >= y + 0.004 && q <= y + 0.004 + h) return false; } return true; }
// a point on the floor where a small thing of radius r can lie: no solid collider over it up to 0.6 m, real floor under it
export function floorFree(world, x, z, floorY, r = 0.12) {
  for (const c of world.cols) {
    if (!c.enabled || !c.solid) continue; if (c.maxY < floorY + 0.02 || c.minY > floorY + 0.6) continue;
    if (x > c.minX - r && x < c.maxX + r && z > c.minZ - r && z < c.maxZ + r) return false;
  }
  const g = world.groundAt(x, z, floorY + 0.3); return g !== null && Math.abs(g - floorY) < 0.08;
}
// colliders that look like a furniture top: centre inside box (world x0..x1, z0..z1), top hmin..hmax above floorY
export function topsIn(cols, box, floorY, o = {}) {
  const out = [], hmin = o.hmin ?? 0.4, hmax = o.hmax ?? 1.6;
  for (const c of cols) {
    if (!c.enabled || !c.solid || SKIP.has(c.tag)) continue;
    const top = c.maxY - floorY, w = c.maxX - c.minX, d = c.maxZ - c.minZ;
    if (top < hmin || top > hmax || w < 0.2 || d < 0.2 || w > 3.4 || d > 3.4) continue;
    const cx = (c.minX + c.maxX) / 2, cz = (c.minZ + c.maxZ) / 2;
    if (cx < box.x0 || cx > box.x1 || cz < box.z0 || cz > box.z1) continue;
    out.push(c);
  }
  return out;
}
// the four edges of a collider top: { a, b (x/z ends), n (outward normal), len, free (0..3 free floor samples outside) }
export function edgesOf(c, world, floorY) {
  const E = [
    { n: [0, -1], a: [c.minX, c.minZ], b: [c.maxX, c.minZ] }, { n: [0, 1], a: [c.minX, c.maxZ], b: [c.maxX, c.maxZ] },
    { n: [-1, 0], a: [c.minX, c.minZ], b: [c.minX, c.maxZ] }, { n: [1, 0], a: [c.maxX, c.minZ], b: [c.maxX, c.maxZ] },
  ];
  for (const e of E) {
    e.len = Math.hypot(e.b[0] - e.a[0], e.b[1] - e.a[1]);
    let ok = 0; for (const t of [0.25, 0.5, 0.75]) { const x = e.a[0] + (e.b[0] - e.a[0]) * t + e.n[0] * 0.38, z = e.a[1] + (e.b[1] - e.a[1]) * t + e.n[1] * 0.38; if (floorFree(world, x, z, floorY, 0.15)) ok++; }
    e.free = ok;
  }
  return E;
}
// a spot on top of collider c, `inset` m in from edge e at fraction t along it, flat for `foot` m around and with `need` m
// free above: { x, y (the drawn surface), z } or null
export function spotOn(tris, c, e, t, inset, need = 0.12, foot = 0.07) {
  const x = e.a[0] + (e.b[0] - e.a[0]) * t - e.n[0] * inset, z = e.a[1] + (e.b[1] - e.a[1]) * t - e.n[1] * inset;
  const top = c.maxY, s = surfaceBelow(tris, x, top + 0.45, z, top - 0.25);
  if (!s || s.up < 0.9 || Math.abs(s.y - top) > 0.09) return null;
  for (const [dx, dz] of [[foot, 0], [-foot, 0], [0, foot], [0, -foot]]) { const q = surfaceBelow(tris, x + dx, top + 0.45, z + dz, top - 0.25); if (!q || q.up < 0.9 || Math.abs(q.y - s.y) > 0.012) return null; }
  if (!clearAbove(tris, x, s.y, z, need)) return null;
  return { x, y: s.y, z };
}
// every spot on the furniture tops of a room, worked out a little at a time (a generator: yield = "next frame")
export function* roomSpots(world, root, box, floorY, o, out) {
  const tops = []; // [collider, its usable edges]
  for (const c of topsIn(world.cols, box, floorY, o)) { const es = edgesOf(c, world, floorY).filter((e) => e.free >= (o.minFree ?? 2) && e.len >= 0.28); if (es.length) tops.push([c, es]); yield; }
  if (!tops.length) return out;
  const need = o.need ?? 0.11, foot = o.foot ?? 0.07, meshes = meshesIn(root, box, floorY - 0.2, floorY + (o.hmax ?? 1.6) + 0.6); yield;
  const tris = yield* trisIn(meshes, tops.map(([c]) => ({ x0: c.minX - 0.02, x1: c.maxX + 0.02, z0: c.minZ - 0.02, z1: c.maxZ + 0.02, y0: c.maxY - 0.26, y1: c.maxY + Math.max(0.46, need + 0.1) }))); yield;
  for (let i = 0; i < tops.length; i++) {
    const [c, es] = tops[i];
    for (const e of es) { for (const t of o.ts || [0.3, 0.5, 0.7]) { const sp = spotOn(tris[i], c, e, t, o.inset ?? 0.1, need, foot); if (sp) out.push({ c, e, sp }); } yield; }
  }
  return out;
}
