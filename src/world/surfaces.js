// Free spots on furniture tops (desks, tables, counters, shelves, cabinets, beds), for things that are put down there or
// fall off them. Candidates come from the colliders; each spot is then checked with rays against what is really drawn
// there, so nothing is put inside another object, under a shelf it does not fit under, or in the air.
// Rays are cast only against the meshes near a room (meshesIn), which keeps each one cheap.
import * as THREE from 'three';

const ray = new THREE.Raycaster(), V = new THREE.Vector3(), DOWN = new THREE.Vector3(0, -1, 0), UP = new THREE.Vector3(0, 1, 0), NM = new THREE.Matrix3(), N = new THREE.Vector3(), SPH = new THREE.Sphere();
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
// first drawn surface below (x, y0, z), down to y1: { y, up (normal.y), obj } or null
export function surfaceBelow(meshes, x, y0, z, y1) {
  ray.set(V.set(x, y0, z), DOWN); ray.near = 0; ray.far = y0 - y1; const h = ray.intersectObjects(meshes, false)[0];
  if (!h) return null;
  let up = 1; if (h.face && !h.object.isInstancedMesh) { NM.getNormalMatrix(h.object.matrixWorld); N.copy(h.face.normal).applyMatrix3(NM).normalize(); up = N.y; }
  return { y: h.point.y, up, obj: h.object };
}
// nothing drawn within h above (x, y, z)
export function clearAbove(meshes, x, y, z, h) { ray.set(V.set(x, y + 0.004, z), UP); ray.near = 0; ray.far = h; return ray.intersectObjects(meshes, false).length === 0; }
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
export function spotOn(meshes, c, e, t, inset, need = 0.12, foot = 0.07) {
  const x = e.a[0] + (e.b[0] - e.a[0]) * t - e.n[0] * inset, z = e.a[1] + (e.b[1] - e.a[1]) * t - e.n[1] * inset;
  const top = c.maxY, s = surfaceBelow(meshes, x, top + 0.45, z, top - 0.25);
  if (!s || s.up < 0.9 || Math.abs(s.y - top) > 0.09) return null;
  for (const [dx, dz] of [[foot, 0], [-foot, 0], [0, foot], [0, -foot]]) { const q = surfaceBelow(meshes, x + dx, top + 0.45, z + dz, top - 0.25); if (!q || q.up < 0.9 || Math.abs(q.y - s.y) > 0.012) return null; }
  if (!clearAbove(meshes, x, s.y, z, need)) return null;
  return { x, y: s.y, z };
}
// every spot on the furniture tops of a room, worked out a little at a time (a generator: yield = "next frame")
export function* roomSpots(world, root, box, floorY, o, out) {
  const tops = topsIn(world.cols, box, floorY, o); if (!tops.length) return out;
  const meshes = meshesIn(root, box, floorY - 0.2, floorY + (o.hmax ?? 1.6) + 0.6); yield;
  let n = 0;
  for (const c of tops) {
    for (const e of edgesOf(c, world, floorY)) {
      if (e.free < (o.minFree ?? 2) || e.len < 0.28) continue;
      for (const t of o.ts || [0.3, 0.5, 0.7]) { const sp = spotOn(meshes, c, e, t, o.inset ?? 0.1, o.need ?? 0.11, o.foot ?? 0.07); if (sp) out.push({ c, e, sp }); if (++n % 4 === 0) yield; }
    }
  }
  return out;
}
