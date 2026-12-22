// Area: a self-contained chunk of procedural level geometry with colliders, floors, lamps, zones and interactables.
import * as THREE from 'three';
import { liven, bakeLive } from './place.js';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { mat, flat, glow, boxGeo, planeGeo } from '../engine/textures.js';

export class Lamp {
  constructor(area, pos, o) {
    this.area = area; this.pos = pos; this.color = new THREE.Color(o.color ?? 0xffe9c0); this.base = o.intensity ?? 3.2; this.range = o.range ?? 9;
    this.on = o.on !== false; this.mode = o.flicker || 'none'; this.mesh = o.mesh || null; this.litMat = o.litMat; this.offMat = o.offMat;
    this.mult = 1; this.t = Math.random() * 10; this.stutter = 0; this._lit = true; this.hum = o.hum; this.noEvents = !!o.noEvents;
  }
  setOn(v) { this.on = v; if (this.mesh) { this.mesh.material = v ? this.litMat : this.offMat; this._lit = v; } }
  update(dt) {
    this.t += dt; let m = 1;
    if (this.mode === 'bad') { this.stutter -= dt; if (this.stutter <= 0 && Math.random() < dt * 0.35) this.stutter = 0.05 + Math.random() * 0.4; m = this.stutter > 0 ? (Math.random() < 0.55 ? 0.06 : 1) : 1; }
    else if (this.stutter > 0 && this.mode !== 'dying') { this.stutter -= dt; m = Math.random() < 0.55 ? 0.06 : 1; }
    if (this.mode === 'dying') m = 0.3 + 0.7 * (Math.sin(this.t * 13) * Math.sin(this.t * 5.3) > 0.1 ? 1 : 0.12);
    else if (this.mode === 'slow') m = 0.72 + 0.28 * Math.sin(this.t * 2.1);
    this.mult += (m - this.mult) * (1 - Math.exp(-dt * 40));
    if (this.mesh && this.on) { const ev = this.noEvents ? 1 : this.area.world.ev.mult, lit = this.mult * ev > 0.4; if (lit !== this._lit) { this._lit = lit; this.mesh.material = lit ? this.litMat : this.offMat; } }
  }
  get intensity() { return this.on ? this.base * this.mult : 0; }
}

export class Area {
  constructor(world, name, origin = [0, 0, 0], mood = {}) {
    this.world = world; this.name = name; this.origin = new THREE.Vector3(...origin); this.group = new THREE.Group(); this.group.position.copy(this.origin);
    this.group.visible = false; this.cols = []; this.lamps = []; this.floors = []; this.ramps = []; this.zones = []; this.inter = [];
    this.mood = mood; this.updaters = []; this.doors = []; this.spawns = {}; this.props = {};
    world.scene.add(this.group);
  }
  W(x, y, z) { return new THREE.Vector3(x + this.origin.x, y + this.origin.y, z + this.origin.z); }
  spawn(key, x, y, z, yaw = 0) { this.spawns[key] = { x: x + this.origin.x, y: y + this.origin.y, z: z + this.origin.z, yaw }; }
  _mat(m) { if (!m) return mat('concrete'); if (typeof m === 'string') return mat(m); if (Array.isArray(m)) return mat(m[0], m[2] ? { color: m[1], ...m[2] } : { color: m[1] }); return m; }

  box(cx, cy, cz, w, h, d, m, o = {}) {
    const mesh = new THREE.Mesh(boxGeo(w, h, d, o.texel ?? 2), this._mat(m));
    mesh.position.set(cx, cy, cz); if (o.rotY) mesh.rotation.y = o.rotY;
    if (o.jit !== false) { const k = () => 0.0002 + Math.random() * 0.0008; mesh.scale.set(Math.max(0.85, 1 - 2 * k() / w), Math.max(0.85, 1 - 2 * k() / h), Math.max(0.85, 1 - 2 * k() / d)); mesh.userData.jit = 1; } // see props.js JIT (z-fighting)
    mesh.castShadow = o.cast !== false; mesh.receiveShadow = o.recv !== false; (o.parent || this.group).add(mesh);
    if (!o.dyn && !o.parent) mesh.userData.bake = true;
    if (o.col) this.addCol(cx - w / 2, cy - h / 2, cz - d / 2, cx + w / 2, cy + h / 2, cz + d / 2, { occ: o.occ ?? 1, solid: o.solid !== false, view: o.view !== false, tag: o.tag });
    return mesh;
  }
  // a collider that matches an object's real (axis-aligned) bounds; refit() after the object moves
  colFor(obj, o = {}) { const c = this.addCol(0, 0, 0, 0, 0, 0, { occ: 0.4, ...o }); c.fitObj = obj; this.refit(c); return c; }
  refit(c) { let top = c.fitObj; while (top.parent) top = top.parent; top.updateMatrixWorld(true); const b = new THREE.Box3().setFromObject(c.fitObj);
    if (b.isEmpty()) return c;
    c.minX = b.min.x; c.maxX = b.max.x; c.minY = Math.min(b.min.y, this.origin.y); c.maxY = b.max.y; c.minZ = b.min.z; c.maxZ = b.max.z; return c; }
  addCol(x0, y0, z0, x1, y1, z1, o = {}) {
    const q = this.origin;
    const c = { minX: x0 + q.x, maxX: x1 + q.x, minY: y0 + q.y, maxY: y1 + q.y, minZ: z0 + q.z, maxZ: z1 + q.z, occ: o.occ ?? 1, solid: o.solid !== false, view: o.view !== false, enabled: true, tag: o.tag, area: this };
    this.cols.push(c); return c;
  }
  floor(x0, z0, x1, z1, o = {}) {
    const y = o.y ?? 0, w = x1 - x0, d = z1 - z0;
    const mesh = new THREE.Mesh(planeGeo(w, d, o.texel ?? 2), this._mat(o.mat ?? 'concrete'));
    mesh.position.set((x0 + x1) / 2, y, (z0 + z1) / 2); mesh.receiveShadow = true; (o.parent || this.group).add(mesh); if (!o.parent) mesh.userData.bake = true;
    this.floorZone(x0, z0, x1, z1, o); return mesh;
  }
  floorZone(x0, z0, x1, z1, o = {}) { const q = this.origin; this.floors.push({ minX: x0 + q.x, maxX: x1 + q.x, minZ: z0 + q.z, maxZ: z1 + q.z, y: (o.y ?? 0) + q.y, surface: o.surface ?? 'concrete' }); }
  ceiling(x0, z0, x1, z1, y, m = 'ceiling', o = {}) {
    const g = planeGeo(x1 - x0, z1 - z0, o.texel ?? 2).clone(); g.rotateX(Math.PI);
    const mesh = new THREE.Mesh(g, this._mat(m)); mesh.position.set((x0 + x1) / 2, y, (z0 + z1) / 2); mesh.receiveShadow = true; (o.parent || this.group).add(mesh); if (!o.parent) mesh.userData.bake = true; return mesh;
  }
  // merge all bakeable static meshes (same material + shadow flags) into single meshes: big draw-call saving
  bake() { const it = this.bakeSteps(); while (!it.next().done); }
  // where the object scares can come from (audio/objscares.js): tagged furniture (userData.scare) and the raw spots the dressing
  // code left (vent grilles, gaps in the ceiling), in world space. Taken before baking merges the meshes away.
  collectSpots(root = this.group) {
    const spots = (this.spots ||= []); root.updateMatrixWorld(true);
    const add = (kind, pos) => { if (!spots.some((q) => q.kind === kind && q.pos.distanceToSquared(pos) < 0.8)) spots.push({ kind, pos, used: false }); };
    root.traverse((o) => { if (o.userData.scare && !o.userData.scareTaken) { o.userData.scareTaken = true; const b = new THREE.Box3().setFromObject(o); add(o.userData.scare, b.isEmpty() ? o.getWorldPosition(new THREE.Vector3()) : b.getCenter(new THREE.Vector3())); } });
    for (const r of this.rawSpots || []) add(r.kind, (r.parent || this.group).localToWorld(new THREE.Vector3(...r.local)));
    this.rawSpots = [];
    return spots;
  }
  *bakeSteps() {
    this.collectSpots();
    liven(this, this.group); bakeLive(this); yield; // drawers and cabinet doors that were added outside a placer
    if (globalThis.__noBake) return; // debug tools (probe.mjs) want the original meshes
    const groups = new Map(); const list = [];
    for (const ch of this.group.children) if (ch.isMesh && ch.userData.bake && !ch.userData.inter) list.push(ch);
    for (const m of list) { const k = m.material.uuid + (m.castShadow ? 'c' : 'n') + (m.receiveShadow ? 'r' : 'n'); if (!groups.has(k)) groups.set(k, []); groups.get(k).push(m); }
    let nb = 0; for (const [, arr] of groups) {
      if (++nb % 10 === 0) yield;
      const geos = arr.map((m) => { m.updateMatrix(); const g = m.geometry.clone(); g.applyMatrix4(m.matrix); return g; });
      let merged = null; try { merged = mergeGeometries(geos, false); } catch (e) { merged = null; }
      if (!merged) { geos.forEach((g) => g.dispose()); continue; }
      const mm = new THREE.Mesh(merged, arr[0].material); mm.castShadow = arr[0].castShadow; mm.receiveShadow = arr[0].receiveShadow; mm.userData.baked = true; this.group.add(mm);
      for (const m of arr) this.group.remove(m); geos.forEach((g) => g.dispose());
    }
  }
  // merge every single-material, childless, visible mesh under `root` (any depth) into one mesh per material, in root's
  // space. For purely static furniture such as filled archive shelves: hundreds of draw calls become a handful.
  bakeGroup(root) { const it = this.bakeGroupSteps(root); let r; do { r = it.next(); } while (!r.done); return root; }
  *bakeGroupSteps(root) {
    this.collectSpots(root);
    if (globalThis.__noBake) return root;
    root.updateMatrixWorld(true); const inv = new THREE.Matrix4().copy(root.matrixWorld).invert(), M = new THREE.Matrix4();
    const buckets = new Map(), done = [];
    const list = []; root.traverse((o) => { if (o.isMesh) list.push(o); }); let n = 0;
    for (const o of list) {
      if (++n % 120 === 0) yield;
      if (!o.isMesh || Array.isArray(o.material) || !o.visible || o.children.length || o.userData.inter) continue;
      let skip = false; for (let q = o; q && q !== root; q = q.parent) if (q.userData.noBake) skip = true; if (skip) continue; // animated pieces (clock hands)
      let g = o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone();
      for (const n of Object.keys(g.attributes)) if (n !== 'position' && n !== 'normal' && n !== 'uv' && !(n === 'color' && o.material.vertexColors)) g.deleteAttribute(n);
      if (!g.attributes.normal) g.computeVertexNormals();
      if (!g.attributes.uv) g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(g.attributes.position.count * 2), 2));
      g.clearGroups(); M.multiplyMatrices(inv, o.matrixWorld); g.applyMatrix4(M);
      if (M.determinant() < 0) { for (const n of ['position', 'normal', 'uv']) { const at = g.attributes[n], k = at.itemSize, arr = at.array; for (let i = 0; i < at.count; i += 3) for (let c = 0; c < k; c++) { const t = arr[(i + 1) * k + c]; arr[(i + 1) * k + c] = arr[(i + 2) * k + c]; arr[(i + 2) * k + c] = t; } } }
      const key = o.material.uuid + (o.castShadow ? 'c' : 'n') + (o.receiveShadow ? 'r' : 'n') + o.renderOrder;
      if (!buckets.has(key)) buckets.set(key, { m: o, geos: [] }); buckets.get(key).geos.push(g); done.push(o);
    }
    yield;
    for (const o of done) o.removeFromParent();
    let nb = 0; for (const { m, geos } of buckets.values()) {
      if (++nb % 8 === 0) yield;
      let merged = null; try { merged = mergeGeometries(geos, false); } catch (e) { merged = null; }
      geos.forEach((g) => g.dispose()); if (!merged) continue;
      const mm = new THREE.Mesh(merged, m.material); mm.castShadow = m.castShadow; mm.receiveShadow = m.receiveShadow; mm.renderOrder = m.renderOrder; mm.userData.baked = true; root.add(mm);
    }
    return root;
  }
  // stairs: rises along `axis` from y0 (min side) to y1 (max side); walkable via ramp, drawn as steps
  stairs(x0, z0, x1, z1, y0, y1, axis = 'z', o = {}) {
    const q = this.origin;
    this.ramps.push({ minX: x0 + q.x, maxX: x1 + q.x, minZ: z0 + q.z, maxZ: z1 + q.z, y0: y0 + q.y, y1: y1 + q.y, axis, surface: o.surface ?? 'concrete' });
    const n = o.steps ?? 14, len = axis === 'z' ? z1 - z0 : x1 - x0, wd = axis === 'z' ? x1 - x0 : z1 - z0, lo = Math.min(y0, y1) - 3;
    for (let i = 0; i < n; i++) {
      const top = y0 + (y1 - y0) * ((i + 0.5) / n), p = (axis === 'z' ? z0 : x0) + (len * (i + 0.5)) / n, hh = top - lo;
      const m = new THREE.Mesh(boxGeo(axis === 'z' ? wd : len / n, hh, axis === 'z' ? len / n : wd, 1.2), this._mat(o.mat ?? 'concrete'));
      m.position.set(axis === 'z' ? (x0 + x1) / 2 : p, lo + hh / 2, axis === 'z' ? p : (z0 + z1) / 2); m.receiveShadow = true; m.castShadow = true; (o.parent || this.group).add(m); if (!o.parent) m.userData.bake = true;
    }
  }
  // axis-aligned wall with openings [{at, w, h, y, frame, glass}]
  wall(x1, z1, x2, z2, o = {}) {
    const h = o.h ?? 2.8, t = o.t ?? 0.22, alongX = Math.abs(z1 - z2) < 1e-6;
    const a0 = alongX ? Math.min(x1, x2) : Math.min(z1, z2), a1 = alongX ? Math.max(x1, x2) : Math.max(z1, z2), fixed = alongX ? z1 : x1;
    const ops = (o.open || []).map((p) => ({ at: p.at, w: p.w ?? 0.95, h: p.h ?? 2.1, y: p.y ?? 0, frame: p.frame, glass: p.glass })).sort((p, q) => p.at - q.at);
    const m = o.mat ?? 'concrete', texel = o.texel ?? h, col = o.col !== false;
    const seg = (s0, s1, yb, yt, glass) => {
      if (s1 - s0 < 0.01 || yt - yb < 0.01) return;
      const len = s1 - s0, mid = (s0 + s1) / 2, hh = yt - yb;
      const mm = glass ? mat('glassDirty', { transparent: true, opacity: 0.34, color: 0xb8d4d0 }) : m;
      const oo = { col, texel, occ: glass ? 0.4 : 1, view: !glass, cast: !glass, parent: o.parent };
      if (alongX) this.box(mid, yb + hh / 2, fixed, len, hh, t, mm, oo); else this.box(fixed, yb + hh / 2, mid, t, hh, len, mm, oo);
    };
    let cur = a0;
    for (const p of ops) {
      const s0 = p.at - p.w / 2, s1 = p.at + p.w / 2;
      seg(cur, s0, 0, h);
      if (p.y > 0) seg(s0, s1, 0, p.y);
      seg(s0, s1, p.y + p.h, h);
      if (p.glass) seg(s0, s1, p.y, p.y + p.h, true);
      if (p.frame !== false && !p.glass && p.h >= 1.9 && p.y === 0) {
        const fm = 'woodDark', ft = t + 0.06; // jambs 5 mm into the opening, head 4 mm below the lintel: no face shares the wall's plane
        if (alongX) { this.box(s0 - 0.03, p.h / 2, fixed, 0.07, p.h, ft, fm, { cast: false, parent: o.parent }); this.box(s1 + 0.03, p.h / 2, fixed, 0.07, p.h, ft, fm, { cast: false, parent: o.parent }); this.box(p.at, p.h + 0.031, fixed, p.w + 0.14, 0.07, ft + 0.004, fm, { cast: false, parent: o.parent }); }
        else { this.box(fixed, p.h / 2, s0 - 0.03, ft, p.h, 0.07, fm, { cast: false, parent: o.parent }); this.box(fixed, p.h / 2, s1 + 0.03, ft, p.h, 0.07, fm, { cast: false, parent: o.parent }); this.box(fixed, p.h + 0.031, p.at, ft + 0.004, 0.07, p.w + 0.14, fm, { cast: false, parent: o.parent }); }
      }
      cur = s1;
    }
    seg(cur, a1, 0, h);
  }
  // rectangular room: floor, ceiling, 4 walls. open: {n:[],s:[],e:[],w:[]} (n: z=z0, s: z=z1, w: x=x0, e: x=x1)
  room(x0, z0, x1, z1, o = {}) {
    const h = o.h ?? 2.8, wm = o.wall ?? 'concrete', open = o.open || {};
    if (o.floor !== null) this.floor(x0, z0, x1, z1, { mat: o.floor ?? 'concrete', surface: o.surface ?? 'concrete', y: o.y ?? 0, texel: o.floorTexel, parent: o.parent });
    if (o.ceil !== null) this.ceiling(x0, z0, x1, z1, (o.y ?? 0) + h, o.ceil ?? 'ceiling', { parent: o.parent });
    const wo = { h, mat: wm, t: o.t, texel: o.wallTexel, parent: o.parent };
    if (o.walls?.n !== false) this.wall(x0, z0, x1, z0, { ...wo, open: open.n });
    if (o.walls?.s !== false) this.wall(x0, z1, x1, z1, { ...wo, open: open.s });
    if (o.walls?.w !== false) this.wall(x0, z0, x0, z1, { ...wo, open: open.w });
    if (o.walls?.e !== false) this.wall(x1, z0, x1, z1, { ...wo, open: open.e });
  }
  // ---- lights ----
  lamp(x, y, z, o = {}) { const l = new Lamp(this, this.W(x, y, z), o); this.lamps.push(l); return l; }
  // fluorescent ceiling fixture (mesh + lamp). o: {dir:'x'|'z', len, color, intensity, flicker, on, y}
  fixture(x, z, o = {}) {
    const y = o.y ?? 2.72, len = o.len ?? 1.25, dir = o.dir ?? 'x';
    const litM = glow(o.glowColor ?? 0xf2f0d8, 1), offM = flat(0x303430);
    const housing = this.box(x, y + 0.02, z, dir === 'x' ? len + 0.1 : 0.22, 0.07, dir === 'x' ? 0.22 : len + 0.1, 'metalDark', { cast: false, texel: 1 });
    const tube = this.box(x, y - 0.025, z, dir === 'x' ? len : 0.1, 0.03, dir === 'x' ? 0.1 : len, litM, { cast: false, dyn: true });
    const lamp = this.lamp(x, y - 0.25, z, { color: o.color ?? 0xe8ecd0, intensity: o.intensity ?? 2.8, range: o.range ?? 9, flicker: o.flicker, on: o.on, mesh: tube, litMat: litM, offMat: offM });
    if (o.on === false) tube.material = offM; lamp.housing = housing; return lamp;
  }
  bulb(x, y, z, o = {}) { // bare hanging bulb
    const litM = glow(0xffe0a0), offM = flat(0x403a30);
    const m = new THREE.Mesh(new THREE.SphereGeometry(0.06, 6, 5), litM); m.position.set(x, y, z); this.group.add(m);
    this.box(x, y + 0.4, z, 0.015, 0.8, 0.015, 'black', { cast: false });
    const l = this.lamp(x, y - 0.1, z, { color: o.color ?? 0xffd890, intensity: o.intensity ?? 3, range: o.range ?? 8, flicker: o.flicker, mesh: m, litMat: litM, offMat: offM });
    return l;
  }
  // ---- zones ----
  zone(min, max, z = {}) { const q = this.origin; this.zones.push({ ...z, min: new THREE.Vector3(min[0] + q.x, min[1] + q.y, min[2] + q.z), max: new THREE.Vector3(max[0] + q.x, max[1] + q.y, max[2] + q.z), area: this, vol: (max[0] - min[0]) * (max[2] - min[2]) }); }
  // ---- interaction ----
  interact(o) {
    const it = { enabled: true, radius: 1.0, ...o, area: this }; it.hit = [];
    if (o.onUse && o.reach !== false) { const orig = o.onUse, G = this.world.G; it.onUse = (self) => (G.act ? G.act.run(it, orig) : orig(self)); }
    if (o.hitbox) { const [w, h, d, x, y, z] = o.hitbox; const hb = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), new THREE.MeshBasicMaterial()); hb.visible = false; hb.position.set(x ?? 0, y ?? 0, z ?? 0); it.obj.add(hb); it.hit.push(hb); }
    it.obj.traverse((m) => { if (m.isMesh) it.hit.push(m); });
    for (const m of it.hit) m.userData.inter = it;
    this.inter.push(it); if (this.world.active && this.world.active.includes(this)) this.world.inter.push(it); // late-created interactables (e.g. the car items) must be pickable at once
    return it;
  }
  add(obj) { this.group.add(obj); return obj; }
  onUpdate(fn) { this.updaters.push(fn); }
}
