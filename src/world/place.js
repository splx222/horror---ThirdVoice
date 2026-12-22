// Placement helpers for the area builders. Static pieces go into one group that is merged per material at the end (a few
// draw calls per area). Everything rests exactly where it belongs: on the floor or on a surface (its lowest vertex 1 mm
// above it), flush against a wall face (taken from the area's Layout, wainscot included), or inside a drawer's tray.
import * as THREE from 'three';
import * as P from './props.js';
import { drawerBehavior, drawerOpen, hingeBehavior } from '../interaction/devices.js';
import { fillDrawer } from './clutter.js';

// Every drawer (userData.isDrawer) and small hinged door (userData.hinge) inside `root` becomes a live part: it is moved
// out of the merged static group into the area's group (same world transform) and gets its behaviour. Pieces marked
// userData.static keep their drawers shut and baked. bakeLive() later merges each live part's own meshes per material.
export function liven(a, root) {
  root.updateMatrixWorld(true); const parts = [];
  root.traverse((o) => {
    if (!(o.userData.isDrawer || o.userData.hinge) || o.userData.live) return;
    for (let q = o; q && q !== root.parent; q = q.parent) if (q.userData.static) return;
    parts.push(o);
  });
  for (const o of parts) { a.group.attach(o); o.userData.live = true; (a._live || (a._live = [])).push(o); if (o.userData.isDrawer) drawerBehavior(a, o); else hingeBehavior(a, o); }
  return parts;
}
export function bakeLive(a) {
  // the insides of lockers and drawers (world/clutter.js), now that the story's own things are in them
  if (a._late) { const L = a._late; a._late = null; for (const f of L) { try { f(); } catch (e) { console.warn('clutter', e); } } }
  for (const o of a._live || []) if (o.userData.isDrawer && !o.userData.filled) { try { fillDrawer(a, o); } catch (e) { console.warn('clutter', e); } }
  if (globalThis.__noBake || /[?&]nobake/.test(location.search)) return;
  for (const o of a._live || []) {
    if (o.userData.liveBaked) continue; o.userData.liveBaked = true;
    const st = o.userData.drawer || o.userData.hingeSt, it = st && st.it; if (!it) continue;
    o.traverse((m) => { if (m.isMesh && m.userData.inter === it && m.visible) m.userData.inter = undefined; });
    a.bakeGroup(o);
    it.hit = it.hit.filter((m) => m.parent); for (const m of o.children) if (m.isMesh && m.userData.baked) { m.userData.inter = it; it.hit.push(m); }
  }
}


export function placer(G, a) {
  const L = a.layout, fx = new THREE.Group(); fx.name = 'furnish'; a.group.add(fx);
  const reserve = (r, e, s, w) => { (r.reserved || (r.reserved = { n: [], s: [], w: [], e: [] }))[e].push({ at: s, w: w + 0.3 }); };
  const put = (obj, x, z, ry = 0, y = 0, parent = fx) => P.restOn(parent, obj, x, y, z, ry);
  // footprint w (local x) × d (local z), rotated by ry (quarter turns)
  const col = (x, z, w, d, h, ry = 0, occ = 0.3, y0 = 0) => { const q = Math.round(ry / (Math.PI / 2)) % 2 !== 0; const W = q ? d : w, D = q ? w : d; return a.addCol(x - W / 2, y0, z - D / 2, x + W / 2, y0 + h, z + D / 2, { occ, view: h > 1.2, tag: 'furnish' }); };
  const colObj = (obj, occ = 0.35) => { obj.updateWorldMatrix(true, false); const b = new THREE.Box3().setFromObject(obj), q = a.origin; return a.addCol(b.min.x - q.x, Math.max(0, b.min.y - q.y), b.min.z - q.z, b.max.x - q.x, b.max.y - q.y, b.max.z - q.z, { occ, view: b.max.y - q.y > 1.2, tag: 'furnish' }); };
  const solid = (obj, x, z, ry = 0, occ = 0.35, parent = fx) => { put(obj, x, z, ry, 0, parent); colObj(obj, occ); return obj; };
  const on = (obj, x, top, z, ry = 0, parent = fx) => put(obj, x, z, ry, top, parent);
  // a wall piece (front = local +z) hung on the inner face of edge e of rectangle id; s runs along the wall, y = centre height
  const wall = (id, e, s, y, obj, o = {}) => {
    const r = L.by[id], g = L.edgeOf(r, e); obj.position.set(0, 0, 0); obj.rotation.set(0, 0, 0); obj.updateMatrixWorld(true);
    const bb = new THREE.Box3().setFromObject(obj), hh = bb.max.y - bb.min.y;
    const dado = r.dado && y - hh / 2 < (r.dadoH ?? 0.95) + 0.01 ? L.DT : r.skirt && y - hh / 2 < 0.11 ? 0.018 : 0;
    const n = g.fixed + g.dir * (L.T / 2 + dado + 0.0015 + (o.off ?? 0) - bb.min.z);
    if (g.along === 'x') obj.position.set(s, r.y + y, n); else obj.position.set(n, r.y + y, s);
    obj.rotation.y = e === 'n' ? 0 : e === 's' ? Math.PI : e === 'w' ? Math.PI / 2 : -Math.PI / 2;
    (o.parent || fx).add(obj); obj.userData.wallPiece = true; reserve(r, e, s, bb.max.x - bb.min.x); return obj;
  };
  // a floor-standing piece pushed against edge e of rectangle id (its back flush with the wall / wainscot), s along the wall
  const against = (id, e, s, obj, o = {}) => {
    const r = L.by[id], g = L.edgeOf(r, e); obj.position.set(0, 0, 0); obj.rotation.set(0, 0, 0); obj.updateMatrixWorld(true);
    const bb = new THREE.Box3().setFromObject(obj); const dado = r.dado ? L.DT : r.skirt ? 0.018 : 0;
    const n = g.fixed + g.dir * (L.T / 2 + dado + 0.004 + (o.off ?? 0) - bb.min.z), ry = e === 'n' ? 0 : e === 's' ? Math.PI : e === 'w' ? Math.PI / 2 : -Math.PI / 2;
    const x = g.along === 'x' ? s : n, z = g.along === 'x' ? n : s; put(obj, x, z, ry, r.y, o.parent || fx); reserve(r, e, s, bb.max.x - bb.min.x);
    if (o.col !== false) colObj(obj, o.occ ?? 0.35); return obj;
  };
  // filing cabinet: interactive ones live outside the merged group so their drawers can move
  const cabinet = (x, z, ry, o = {}) => { const c = P.cabinet({ n: o.n ?? 3, color: o.color, files: o.files }); if (o.live === false) c.group.userData.static = true; put(c.group, x, z, ry, 0, fx); liven(a, c.group); col(x, z, 0.5, 0.6, c.h, ry, 0.4); return c; };
  const cabinetAgainst = (id, e, s, o = {}) => { const c = P.cabinet({ n: o.n ?? 3, color: o.color, files: o.files }); if (o.live === false) c.group.userData.static = true; against(id, e, s, c.group, { col: false }); colObj(c.group, 0.4); liven(a, c.group); return c; };
  // desk with a real drawer pedestal (interactive drawers unless live:false)
  const desk = (x, z, ry, w = 1.5, d = 0.75, o = {}) => { const g = P.desk(w, d, o); if (o.live === false) g.userData.static = true; put(g, x, z, ry, 0, fx); liven(a, g); col(x, z, w, d, 0.78, ry, 0.3).view = false; return g; };
  // an item that can be picked up, lying on a surface at height `top` (area-local) or inside a drawer
  const item = (key, x, top, z, ry = 0, opts = {}) => { const m = G.itemsSys.makeMesh(G.itemsSys.defOf(key)); P.restOn(a.group, m, x, top, z, ry); const it = G.itemsSys.pickup(a, key, m, { examine: true, ...opts }); it.mesh = m; return it; };
  const itemIn = (dr, key, x, z, ry = 0, opts = {}) => { const m = G.itemsSys.makeMesh(G.itemsSys.defOf(key)); P.restOn(dr, m, x, dr.userData.floor, z, ry); const it = G.itemsSys.pickup(a, key, m, { examine: true, hitbox: [0.16, 0.07, 0.12, 0, 0.02, 0], ...opts }); it.can = () => drawerOpen(dr); it.mesh = m; return it; };
  // loose paper on a floor rectangle without two sheets overlapping (overlapping sheets at one height would flicker)
  const scraps = (x0, z0, x1, z1, n, seed = 1, mat) => {
    let s = seed * 9301 + 49297; const r = () => ((s = (s * 16807) % 2147483647) / 2147483647); const pts = [];
    for (let i = 0, k = 0; i < n && k < n * 30; k++) { const x = x0 + r() * (x1 - x0), z = z0 + r() * (z1 - z0); if (pts.some(([px, pz]) => Math.hypot(px - x, pz - z) < 0.42)) continue; pts.push([x, z]); i++;
      const m = new THREE.Mesh(new THREE.BoxGeometry(0.21, 0.002, 0.28), mat); m.position.set(x, 0.0012, z); m.rotation.y = r() * 6.28; m.receiveShadow = true; fx.add(m); }
  };
  const done = () => { const it = doneSteps(); while (!it.next().done); };
  function* doneSteps() { liven(a, fx); bakeLive(a); yield; if (!/[?&]nobake/.test(location.search)) yield* a.bakeGroupSteps(fx); }
  return { fx, put, col, colObj, solid, on, wall, against, cabinet, cabinetAgainst, desk, item, itemIn, scraps, done, doneSteps };
}
