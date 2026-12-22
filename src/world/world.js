// World: area registry, collision, floors/ramps, light pool, zones (reverb / ambience / mood), occlusion + line of sight, interaction picking.
import * as THREE from 'three';
import { figuresReady, sampleFigures, dropFigure } from './figures.js';
import { LightEvents } from './lightevents.js';
import { texCacheRef, matCacheRef } from '../engine/textures.js';

function segBox(a, b, c) {
  let t0 = 0, t1 = 1; const dx = b.x - a.x, dy = b.y - a.y, dz = b.z - a.z;
  const t = (p, d, mn, mx) => {
    if (Math.abs(d) < 1e-9) return p >= mn && p <= mx;
    let u = (mn - p) / d, v = (mx - p) / d; if (u > v) { const w = u; u = v; v = w; }
    if (u > t0) t0 = u; if (v < t1) t1 = v; return t0 <= t1;
  };
  return t(a.x, dx, c.minX, c.maxX) && t(a.z, dz, c.minZ, c.maxZ) && t(a.y, dy, c.minY, c.maxY);
}
const _col = new THREE.Color();
export const MOOD_GAIN = 2.4;

// Anti z-fighting pass over a finished area: every small mesh not already handled moves by a random fraction of a millimetre —
// boxes shrink a little per axis, flat pieces (labels, sign faces, paper) step along their facing direction — so two faces that
// were modelled in exactly the same plane no longer share it. Big architecture (> 4 m) and merged meshes are left alone.
const _jb = new THREE.Box3(), _jv = new THREE.Vector3(), _ja = new THREE.Vector3();
function jitterSmall(root) {
  root.traverse((o) => {
    if (!o.isMesh || o.userData.baked || o.userData.jit || !o.geometry) return; o.userData.jit = 1;
    const g = o.geometry; if (!g.boundingBox) g.computeBoundingBox(); _jb.copy(g.boundingBox).getSize(_jv);
    if (Math.max(_jv.x, _jv.y, _jv.z) > 4) return;
    const k = () => 0.0002 + Math.random() * 0.0007;
    for (const ax of ['x', 'y', 'z']) {
      const sz = _jv[ax] * Math.abs(o.scale[ax]);
      if (sz < 1e-4) { _ja.set(0, 0, 0); _ja[ax] = (Math.random() < 0.5 ? -1 : 1) * k(); _ja.applyQuaternion(o.quaternion); o.position.add(_ja); }
      else o.scale[ax] *= Math.max(0.85, 1 - (2 * k()) / sz);
    }
  });
}
// Wall-hung pieces (signs, plates, mirrors, frames, clocks) that ended up a few centimetres off their wall: a thin object that
// touches nothing, with a wall face (from the merged architecture) behind it within 25 cm, is moved flush against that face.
// A generator: it yields every few milliseconds, so building an area in the background never holds a frame for long.
function* snapThinToWalls(a) {
  a.group.updateMatrixWorld(true); let t0 = performance.now();
  const faces = { x: [], z: [] }; const v = [new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()], e1 = new THREE.Vector3(), e2 = new THREE.Vector3();
  const baked = []; a.group.traverse((o) => { if (!o.isMesh || !o.userData.baked || !o.visible) return; const m = o.material; if (m && m.transparent && !m.depthWrite) return; baked.push(o); });
  for (const o of baked) {
    const pos = o.geometry.attributes.position, idx = o.geometry.index, n = idx ? idx.count : pos.count;
    for (let i = 0; i < n; i += 3) {
      if ((i % 3072) === 0 && performance.now() - t0 > 4) { yield; t0 = performance.now(); }
      for (let k = 0; k < 3; k++) v[k].fromBufferAttribute(pos, idx ? idx.getX(i + k) : i + k).applyMatrix4(o.matrixWorld);
      e1.subVectors(v[1], v[0]); e2.subVectors(v[2], v[0]); const nn = e1.cross(e2); const L = nn.length(); if (L < 1e-8) continue; nn.divideScalar(L);
      const ax = Math.abs(nn.x) > 0.99 ? 'x' : Math.abs(nn.z) > 0.99 ? 'z' : null; if (!ax) continue; const ot = ax === 'x' ? 'z' : 'x';
      faces[ax].push({ c: v[0][ax], s: Math.sign(nn[ax]), lo: Math.min(v[0][ot], v[1][ot], v[2][ot]), hi: Math.max(v[0][ot], v[1][ot], v[2][ot]), ylo: Math.min(v[0].y, v[1].y, v[2].y), yhi: Math.max(v[0].y, v[1].y, v[2].y) });
    }
  }
  const moved = []; const b = new THREE.Box3(), sz = new THREE.Vector3(), cols = a.cols.filter((c) => c.enabled !== false);
  for (const c of a.group.children) {
    if (performance.now() - t0 > 4) { yield; t0 = performance.now(); }
    if (c.userData.baked || c.isLight || c.visible === false || c.userData.noSnap) continue;
    b.setFromObject(c); if (b.isEmpty()) continue; b.getSize(sz);
    const ax = sz.x < 0.15 && sz.z > sz.x * 2.5 && sz.y > 0.05 ? 'x' : sz.z < 0.15 && sz.x > sz.z * 2.5 && sz.y > 0.05 ? 'z' : null; if (!ax) continue;
    const ot = ax === 'x' ? 'z' : 'x', olo = b.min[ot], ohi = b.max[ot], cy = (b.min.y + b.max.y) / 2;
    // already touching a wall face or a collision box?
    const touching = faces[ax].some((f) => f.lo < ohi && f.hi > olo && f.ylo < b.max.y && f.yhi > b.min.y && f.c > b.min[ax] - 0.012 && f.c < b.max[ax] + 0.012)
      || cols.some((q) => q.minX < b.max.x + 0.01 && q.maxX > b.min.x - 0.01 && q.minY < b.max.y && q.maxY > b.min.y && q.minZ < b.max.z + 0.01 && q.maxZ > b.min.z - 0.01);
    if (touching) continue;
    let best = null;
    for (const f of faces[ax]) {
      if (f.lo > olo + 0.02 || f.hi < ohi - 0.02 || f.ylo > cy || f.yhi < cy) continue; // the face must cover the object
      const gap = f.s > 0 ? b.min[ax] - f.c : f.c - b.max[ax]; // the face must point at the object
      if (gap > 0 && gap < 0.25 && (!best || gap < best.gap)) best = { gap, s: f.s };
    }
    if (!best) continue;
    const d = -best.s * (best.gap - 0.003); c.position[ax] += d; moved.push([c.name || c.type, +d.toFixed(3), ax, "@" + [b.min.x, b.min.y, b.min.z].map((q) => q.toFixed(2)).join(",") + " size " + [sz.x, sz.y, sz.z].map((q) => q.toFixed(2)).join(",")]);
  }
  return moved;
}
const _zp = new THREE.Vector3();
export class World {
  constructor(G) {
    this.G = G; this.scene = G.scene; this.builders = {}; this.areas = {}; this.active = []; this.cols = []; this.floors = []; this.ramps = []; this.lamps = []; this.zones = []; this.inter = [];
    this.fog = new THREE.FogExp2(0x000000, 0.05); this.scene.fog = this.fog;
    this.ambient = new THREE.AmbientLight(0x404040, 1); this.hemi = new THREE.HemisphereLight(0x303840, 0x201810, 0.6); this.scene.add(this.ambient, this.hemi);
    this.moodT = { fog: new THREE.Color(0), fd: 0.05, amb: new THREE.Color(0x404040), ai: 1, sky: new THREE.Color(0x303840), gnd: new THREE.Color(0x201810), hi: 0.6, bg: new THREE.Color(0) };
    this.scene.background = new THREE.Color(0x000000);
    this.pool = []; for (let i = 0; i < 6; i++) { const l = new THREE.PointLight(0xffffff, 0, 10, 1.6); this.scene.add(l); this.pool.push({ light: l, lamp: null, k: 0 }); }
    this.zone = null; this.raycaster = new THREE.Raycaster(); this.lastFloor = null; this.zoneLock = null; this.rainTarget = 0;
    this.ceilingCache = null; this.pins = []; this.unloaded = new Set();
    // spare lights (intensity 0) that hold the light count steady from the very first shader compile: pinning a new light
    // (the Echo's glow, the car's dome lamp and headlight) takes one out, unloading an area puts its pinned lights back as spares
    this.reserve = { PointLight: [], SpotLight: [] };
    for (const T of ['PointLight', 'PointLight', 'SpotLight']) { const l = new THREE[T](0xffffff, 0); l.name = 'spare'; this.scene.add(l); if (l.target) this.scene.add(l.target); this.reserve[T].push(l); }
    this.ev = new LightEvents(this);
  }
  // Keep a light out of any group that gets hidden. Three.js counts only visible lights, and every change in that count
  // recompiles every material in view (a freeze of 0.1–1 s on Windows). A pinned light lives at the scene root, follows its
  // old parent, and reads intensity 0 while that parent (or any of its ancestors) is hidden.
  pin(light) {
    const par = light.parent; if (!par) return light;
    const anchor = new THREE.Object3D(); anchor.position.copy(light.position); par.add(anchor);
    let tA = null; if (light.target) { tA = new THREE.Object3D(); tA.position.copy(light.target.position); (light.target.parent || par).add(tA); light.target.removeFromParent(); this.scene.add(light.target); }
    par.remove(light); this.scene.add(light);
    const p = { light, anchor, tA, vis: false }; let I = light.intensity;
    Object.defineProperty(light, 'intensity', { configurable: true, get: () => (p.vis ? I : 0), set: (v) => { I = v; } });
    this.pins.push(p); const sp = this.reserve[light.type]; if (sp && sp.length) { const r = sp.pop(); r.removeFromParent(); if (r.target) r.target.removeFromParent(); }
    return light;
  }
  _pins() {
    for (const p of this.pins) {
      let v = true; for (let q = p.anchor; q; q = q.parent) if (!q.visible) { v = false; break; } p.vis = v;
      if (!v) continue; p.anchor.getWorldPosition(p.light.position); if (p.tA) p.tA.getWorldPosition(p.light.target.position);
    }
  }
  // Build the areas the story still needs and compile their shaders ahead of time, a little at a time, so walking into a new
  // part of the station never stops the game to build geometry or compile materials. Called from the opening (black screen).
  async prewarm(names) {
    const G = this.G, gl = G.renderer.gl, yieldF = () => new Promise((r) => setTimeout(r, 16)), frameF = () => new Promise((r) => requestAnimationFrame(() => r()));
    for (const n of names) {
      if (!this.builders[n] || this.unloaded.has(n)) continue;
      const fresh = !this.areas[n];
      if (fresh) { const it = this._build(n); try { for (;;) { const t0 = performance.now(); let r; do { r = it.next(); } while (!r.done && performance.now() - t0 < 5); if (r.done || this.areas[n]) break; await frameF(); } } catch (e) { delete this._building[n]; console.error(e); continue; } }
      const a = this.areas[n]; if (!a || a._warm) continue; a._warm = true; await yieldF();
      const was = a.group.visible; a.group.visible = true;
      { const texs = []; a.group.traverse((o) => { const ms = o.material ? (Array.isArray(o.material) ? o.material : [o.material]) : []; for (const m of ms) for (const k of ['map', 'emissiveMap', 'alphaMap']) if (m[k] && !m[k]._up) { m[k]._up = 1; texs.push(m[k]); } });
        let t0 = performance.now(); for (const t of texs) { try { gl.initTexture(t); } catch (e) {} if (performance.now() - t0 > 6) { await frameF(); t0 = performance.now(); } } } // a few textures per frame
      let pr = null; try { pr = this.compileFor(a.group); } catch (e) { console.warn(e); }
      a.group.visible = was; if (pr) await pr.catch(() => {});
      await yieldF(); await this.uploadSliced(a.group);
    }
  }
  // Compile every shader a group will need, in the background. Two things make three.js compile() miss programs that the
  // first real draw then compiles on the spot (a freeze of 0.1–0.5 s each on Windows): it builds them for the screen,
  // while the game draws into the low-resolution render target (a different colour-space variant), and it compiles each
  // material once, for its first mesh only (an instanced mesh sharing that material needs another variant).
  compileFor(root) {
    const G = this.G, gl = G.renderer.gl, rt = G.renderer.rt, prev = gl.getRenderTarget();
    const tmp = new THREE.Group(), seen = new Map();
    root.traverse((o) => {
      if (!o.isMesh) return; const key = (o.isInstancedMesh ? 'i' : '') + (o.instanceColor ? 'c' : '') + (o.isSkinnedMesh ? 's' : '') + (o.geometry.morphAttributes.position ? o.geometry.morphAttributes.position.length : '');
      for (const m of Array.isArray(o.material) ? o.material : [o.material]) {
        let s = seen.get(m); if (!s) { seen.set(m, (s = new Set([key]))); continue; } if (s.has(key) || o.isSkinnedMesh) continue; s.add(key);
        const px = o.isInstancedMesh ? new THREE.InstancedMesh(o.geometry, m, 1) : new THREE.Mesh(o.geometry, m); if (o.instanceColor) px.instanceColor = o.instanceColor; tmp.add(px);
      }
    });
    const was = root.visible; root.visible = true; if (rt) gl.setRenderTarget(rt);
    try { const a = gl.compileAsync(root, G.player.camera, this.scene), b = tmp.children.length ? gl.compileAsync(tmp, G.player.camera, this.scene) : null; return b ? Promise.all([a, b]) : a; }
    finally { gl.setRenderTarget(prev); root.visible = was; }
  }
  // upload() a few pieces of a group per frame (one draw of a whole area with culling off can take half a second)
  async uploadSliced(root, budget = 6) {
    const kids = root.children.filter((c) => c.visible && !c.isLight); if (!kids.length) return;
    const frameF = () => new Promise((r) => requestAnimationFrame(() => r()));
    let i = 0, n = 24;
    while (i < kids.length) {
      const part = new Set(kids.slice(i, i + n)); for (const c of kids) c.visible = part.has(c);
      const t0 = performance.now(); try { this.upload(root); } finally { for (const c of kids) c.visible = true; }
      const dt = performance.now() - t0; i += n; n = Math.max(4, Math.min(400, Math.round(n * (dt > budget ? 0.5 : dt < budget / 3 ? 2 : 1))));
      await frameF();
    }
  }
  // draw a group once, off screen, with culling off: uploads every geometry buffer (and compiles anything compile() missed,
  // such as shadow variants), so the first real look at it costs nothing
  upload(root) {
    const G = this.G, gl = G.renderer.gl, rt = G.renderer.rt; if (!rt) return;
    const hidden = []; for (const o of this.scene.children) if (o !== root && o.visible && !o.isLight && !o.isCamera && o.isGroup && Object.values(this.areas).some((a) => a.group === o)) { hidden.push(o); o.visible = false; }
    const was = root.visible; root.visible = true; const culled = [];
    root.traverse((m) => { if (m.isMesh && m.frustumCulled) { m.frustumCulled = false; culled.push(m); } });
    const prev = gl.getRenderTarget(); try { gl.setRenderTarget(rt); gl.render(this.scene, G.player.camera); } catch (e) { console.warn(e); }
    gl.setRenderTarget(prev);
    for (const m of culled) m.frustumCulled = true; root.visible = was; for (const o of hidden) o.visible = true;
  }
  // every material made so far, and the lamps' lit / unlit looks, compiled on stand-in meshes: a material that first shows up
  // later (a lamp going out, a swapped texture, a prop that was hidden at upload) does not compile in the middle of play
  async prewarmMaterials() {
    const ms = new Set(Object.values(matCacheRef())); for (const n in this.areas) for (const l of this.areas[n].lamps) { if (l.litMat) ms.add(l.litMat); if (l.offMat) ms.add(l.offMat); }
    const geo = new THREE.BoxGeometry(0.01, 0.01, 0.01), tmp = new THREE.Group(); for (const m of ms) tmp.add(new THREE.Mesh(geo, m));
    try { await this.compileFor(tmp); } catch (e) { console.warn(e); }
  }
  // every figure of the story (all materials, all faces, silhouettes, their shadows) compiled and uploaded before it is ever seen
  async prewarmFigures() {
    const G = this.G, frameF = () => new Promise((r) => requestAnimationFrame(() => r())); await figuresReady; const sp = G.flashlight.spot;
    for (const f of sampleFigures()) {
      const g = new THREE.Group(); g.add(f); g.visible = false; this.scene.add(g); f.position.copy(G.player.pos).y -= 6; f.userData.rig.update(0, true);
      const texs = new Set(); f.traverse((o) => { if (o.isMesh) for (const k of ['map', 'normalMap']) if (o.material[k]) texs.add(o.material[k]); }); for (const t of texs) { if (!t._up) { t._up = 1; try { G.renderer.gl.initTexture(t); } catch (e) {} await frameF(); } }
      try { const pr = this.compileFor(g); if (pr) await pr.catch(() => {}); } catch (e) { console.warn(e); }
      // one mesh per frame; the flashlight's shadow pass is forced too (it is off now, and its shaders would compile at first sight)
      for (const m of f.userData.rig.meshes) { for (const q of f.userData.rig.meshes) q.visible = q === m; const au = sp.shadow.needsUpdate; sp.shadow.needsUpdate = true; this.upload(g); sp.shadow.needsUpdate = au || sp.shadow.autoUpdate; await frameF(); }
      dropFigure(f); this.scene.remove(g);
    }
  }
  define(name, fn) { this.builders[name] = fn; }
  ensure(name) {
    if (!this.areas[name]) { const it = this._build(name); try { while (!it.next().done); } catch (e) { delete this._building[name]; throw e; } }
    return this.areas[name];
  }
  // one build in progress per area: ensure() finishes it at once, prewarm() advances it a few milliseconds per frame
  _build(name) {
    this._building = this._building || {}; if (this._building[name]) return this._building[name];
    const self = this, it = (function* () {
      const b = self.builders[name](self.G, self); const a = b && typeof b.next === 'function' ? yield* b : b;
      yield; a.snapped = yield* snapThinToWalls(a); yield; jitterSmall(a.group); a.name = name;
      if (self.G.extras) { try { yield* self.G.extras.place(a); } catch (e) { console.warn('extra tapes', e); } }
      self.areas[name] = a; delete self._building[name]; return a;
    })();
    return (this._building[name] = it);
  }
  isActive(a) { return this.active.includes(a); }
  show(...names) {
    const want = names.filter(Boolean).map((n) => this.ensure(n));
    for (const a of this.active) if (!want.includes(a)) a.group.visible = false;
    for (const a of want) a.group.visible = true;
    this.active = want; this._gather();
  }
  addVisible(name) { const a = this.ensure(name); if (!this.active.includes(a)) { a.group.visible = true; this.active.push(a); this._gather(); } return a; }
  hide(name) { const a = this.areas[name]; if (!a) return; a.group.visible = false; this.active = this.active.filter((x) => x !== a); this._gather(); }
  // an area the story never returns to: hide it and free its GPU buffers (geometry, one-off canvas textures). Shared, cached
  // textures and materials stay. If something asks for the area again, ensure() simply builds it anew.
  unload(name) {
    const a = this.areas[name]; if (!a) return; this.hide(name); delete this.areas[name]; this.unloaded.add(name);
    this.pins = this.pins.filter((p) => { let q = p.anchor; while (q && q !== a.group) q = q.parent; if (!q) return true; delete p.light.intensity; p.light.intensity = 0; (this.reserve[p.light.type] ||= []).push(p.light); return false; });
    const shared = new Set(Object.values(texCacheRef())); const seenG = new Set(), seenT = new Set();
    a.group.traverse((o) => {
      if (o.geometry && !seenG.has(o.geometry)) { seenG.add(o.geometry); o.geometry.dispose(); }
      const ms = o.material ? (Array.isArray(o.material) ? o.material : [o.material]) : [];
      for (const m of ms) for (const k of ['map', 'emissiveMap', 'alphaMap']) { const t = m[k]; if (t && t.isCanvasTexture && !shared.has(t) && !seenT.has(t)) { seenT.add(t); t.dispose(); } }
    });
    a.group.removeFromParent();
  }
  _gather() {
    this.cols = []; this.floors = []; this.ramps = []; this.lamps = []; this.zones = []; this.inter = [];
    for (const a of this.active) { this.cols.push(...a.cols); this.floors.push(...a.floors); this.ramps.push(...a.ramps); this.lamps.push(...a.lamps); this.zones.push(...a.zones); this.inter.push(...a.inter); }
  }
  refresh() { this._gather(); }
  spawn(areaName, key) { return this.ensure(areaName).spawns[key]; }

  // ---------- moods ----------
  setMood(m, snap = false) {
    const T = this.moodT;
    if (m.fog) { T.fog.set(m.fog[0]); T.fd = m.fog[1]; }
    if (m.ambient) { T.amb.set(m.ambient[0]); T.ai = m.ambient[1]; }
    if (m.hemi) { T.sky.set(m.hemi[0]); T.gnd.set(m.hemi[1]); T.hi = m.hemi[2]; }
    if (m.bg !== undefined) T.bg.set(m.bg); else if (m.fog) T.bg.set(m.fog[0]);
    if (snap) this._applyMood(1);
  }
  _applyMood(k) {
    const T = this.moodT;
    this.fog.color.lerp(T.fog, k); this.fog.density += (T.fd - this.fog.density) * k;
    const dk = this.ev ? this.ev.amb : 1; // a blackout takes the fill light down too, so the dark is real (only the flashlight helps)
    if (this._ai === undefined) { this._ai = this.ambient.intensity; this._hi = this.hemi.intensity; }
    this.ambient.color.lerp(T.amb, k); this._ai += (T.ai * MOOD_GAIN - this._ai) * k; this.ambient.intensity = this._ai * dk;
    this.hemi.color.lerp(T.sky, k); this.hemi.groundColor.lerp(T.gnd, k); this._hi += (T.hi * MOOD_GAIN - this._hi) * k; this.hemi.intensity = this._hi * dk;
    this.scene.background.lerp(T.bg, k);
  }

  // per area with a Layout: the rooms the camera's room connects to (recomputed when the camera changes room or a door closes off)
  _lampAllow(cp) {
    const m = this._allow || (this._allow = new Map()); this._allowT = (this._allowT || 0) + 1;
    for (const a of this.active) {
      if (!a.layout) continue; const r = a.rectAtXYZ(cp);
      if (!r) { m.delete(a); continue; }
      const c = m.get(a); if (c && c.from === r && this._allowT % 30) continue;
      const s = a.nearRects(r, 2); s.from = r; m.set(a, s);
    }
    return m;
  }
  // ---------- collision ----------
  resolve(p, r, h) {
    for (let pass = 0; pass < 2; pass++) for (const c of this.cols) {
      if (!c.solid || !c.enabled) continue;
      if (c.maxY < p.y + 0.38 || c.minY > p.y + h) continue;
      if (p.x < c.minX - r || p.x > c.maxX + r || p.z < c.minZ - r || p.z > c.maxZ + r) continue;
      const cx = Math.max(c.minX, Math.min(p.x, c.maxX)), cz = Math.max(c.minZ, Math.min(p.z, c.maxZ));
      let dx = p.x - cx, dz = p.z - cz; const d2 = dx * dx + dz * dz;
      if (d2 >= r * r) continue;
      if (d2 > 1e-8) { const d = Math.sqrt(d2), pu = r - d; p.x += (dx / d) * pu; p.z += (dz / d) * pu; }
      else { // centre inside box: push out along the shallowest axis
        const l = p.x - c.minX, rr = c.maxX - p.x, u = p.z - c.minZ, dn = c.maxZ - p.z, m = Math.min(l, rr, u, dn);
        if (m === l) p.x = c.minX - r; else if (m === rr) p.x = c.maxX + r; else if (m === u) p.z = c.minZ - r; else p.z = c.maxZ + r;
      }
    }
  }
  groundAt(x, z, y) {
    let best = null, bf = null; const lim = y + 0.75;
    for (const f of this.floors) {
      if (x < f.minX || x > f.maxX || z < f.minZ || z > f.maxZ) continue;
      if (f.y <= lim && (best === null || f.y >= best)) { best = f.y; bf = f; }
    }
    for (const r of this.ramps) {
      if (x < r.minX || x > r.maxX || z < r.minZ || z > r.maxZ) continue;
      const t = r.axis === 'z' ? (z - r.minZ) / (r.maxZ - r.minZ) : (x - r.minX) / (r.maxX - r.minX);
      const ry = r.y0 + (r.y1 - r.y0) * Math.max(0, Math.min(1, t));
      if (ry <= lim + 0.6 && (best === null || ry >= best - 0.05)) { best = ry; bf = r; }
    }
    this.lastFloor = bf; return best;
  }
  surfaceAt(x, z) { const f = this.lastFloor; return f ? f.surface : 'concrete'; }

  // number of walls between two points, weighted (for audio occlusion)
  occluder = (a, b) => {
    let n = 0;
    for (const c of this.cols) { if (!c.enabled || c.occ <= 0) continue; if (segBox(a, b, c)) n += c.occ; }
    if (Math.abs(a.y - b.y) > 3.2) n += 2;
    return Math.min(3, Math.round(n));
  };
  rayBlocked(a, b, ignoreGlass = true, target = null) {
    for (const c of this.cols) { if (!c.enabled || (!c.view && ignoreGlass)) continue;
      if (target && target.x > c.minX - 0.02 && target.x < c.maxX + 0.02 && target.y > c.minY - 0.02 && target.y < c.maxY + 0.02 && target.z > c.minZ - 0.02 && target.z < c.maxZ + 0.02) continue; /* the target sits inside this box (a tape in a locker): it is its container, not a wall */
      if (c.maxY - c.minY < 0.5) continue; if (a.x > c.minX && a.x < c.maxX && a.y > c.minY && a.y < c.maxY && a.z > c.minZ && a.z < c.maxZ) continue; /* ray starts inside (e.g. the seated player in the car) */ if (segBox(a, b, c)) return true; }
    return false;
  }
  rayDist(origin, dir, max = 30) { // distance to first collider along dir
    this._e = this._e || new THREE.Vector3(); this._e.copy(dir).multiplyScalar(max).add(origin); let best = max;
    for (const c of this.cols) { if (!c.enabled || !c.view) continue; if (!segBox(origin, this._e, c)) continue; const mid = new THREE.Vector3((c.minX + c.maxX) / 2, (c.minY + c.maxY) / 2, (c.minZ + c.maxZ) / 2); best = Math.min(best, Math.max(0.2, origin.distanceTo(mid) - 0.5)); }
    return best;
  }

  // ---------- interaction ----------
  pick(cam, maxDist = 2.6) {
    const o = cam.position, dir = this.G.player.forward;
    const meshes = [];
    for (const it of this.inter) {
      if (!it.enabled || (it.can && !it.can())) continue;
      if (!it.area.group.visible) continue;
      it.obj.getWorldPosition(this._ip || (this._ip = new THREE.Vector3()));
      if (this._ip.distanceTo(o) > maxDist + it.radius + 1) continue;
      for (const m of it.hit) meshes.push(m);
    }
    if (!meshes.length) return null;
    this.raycaster.set(o, dir); this.raycaster.far = maxDist;
    const hits = this.raycaster.intersectObjects(meshes, false);
    // first interactable along the ray, except: something inside a container (a tape in an open drawer or locker) or a
    // visible part of another object inside the first one's invisible hitbox wins, if it is within 0.8 m of the first hit
    const cand = [];
    for (const h of hits) { const it = h.object.userData.inter; if (!it || cand.some((c) => c.it === it)) continue; cand.push({ it, h }); }
    if (!cand.length) return null;
    const inside = (obj, box) => { for (let q = obj.parent; q; q = q.parent) if (q === box) return true; return false; };
    let best = cand[0];
    for (const c of cand.slice(1)) {
      if (c.h.distance - cand[0].h.distance > 0.8) break;
      const inBox = !best.h.object.visible && (this._bx || (this._bx = new THREE.Box3())).setFromObject(best.h.object).containsPoint(c.h.point);
      if (inside(c.it.obj, best.it.obj) || (inBox && !inside(best.it.obj, c.it.obj))) best = c;
    }
    const tp = best.h.point;
    if (this.rayBlocked(o, tp.clone().addScaledVector(dir, -0.05), true, tp)) return null;
    return best.it;
  }

  // ---------- zones ----------
  updateZone(p) {
    let best = null;
    for (const z of this.zones) {
      if (p.x < z.min.x || p.x > z.max.x || p.z < z.min.z || p.z > z.max.z || p.y < z.min.y || p.y > z.max.y) continue;
      if (!best || (z.priority ?? 0) > (best.priority ?? 0) || ((z.priority ?? 0) === (best.priority ?? 0) && z.vol < best.vol)) best = z;
    }
    if (this.zoneLock) best = this.zoneLock;
    if (best !== this.zone) { this.zone = best; if (best) this.applyZone(best); }
  }
  applyZone(z) {
    const G = this.G;
    if (z.reverb) G.audio.setReverb(z.reverb, z.wet ?? 0.5);
    if (z.amb) G.audio.setAmbience(z.amb, z.fade ?? 2.5);
    if (z.mood) this.setMood(z.mood);
    this.rainTarget = z.rain ?? 0; this.outdoors = !!z.outdoors;
    G.onZone && G.onZone(z);
  }

  // ---------- update ----------
  update(dt) {
    const G = this.G, pp = G.player.pos;
    this.ev.update(dt); const gm = this.ev.mult;
    this._applyMood(1 - Math.exp(-dt * 1.6));
    for (const l of this.lamps) l.update(dt);
    // stable light pool: keep nearest lamps
    const cp = G.player.camera.position;
    const cand = [], allow = this._lampAllow(cp);
    for (const l of this.lamps) {
      if (!l.on || l.base <= 0) continue; const d = l.pos.distanceToSquared(cp); if (d >= 28 * 28) continue;
      // a lamp in a room that is not connected to the player's room (through at most two doors / openings) would only shine
      // through walls: leave it out of the pool. Areas without a Layout, and the player outside an area's rooms: no filter.
      if (l.area.layout) { const ar = allow.get(l.area); if (ar) { if (l._rect === undefined) l._rect = l.area.rectAtXYZ(l.pos); if (l._rect && !ar.has(l._rect)) continue; } }
      cand.push([d, l]);
    }
    cand.sort((a, b) => a[0] - b[0]);
    const want = new Set(cand.slice(0, this.pool.length).map((c) => c[1]));
    for (const s of this.pool) if (s.lamp && !want.has(s.lamp)) { s.k = this._snap ? 0 : Math.max(0, s.k - dt * 8); if (s.k <= 0) s.lamp = null; }
    const have = new Set(this.pool.map((s) => s.lamp));
    for (const l of want) if (!have.has(l)) { const s = this.pool.find((q) => !q.lamp) || this.pool.reduce((m, q) => (q.k < m.k ? q : m)); s.lamp = l; s.k = 0; s.light.position.copy(l.pos); s.light.color.copy(l.color); s.light.distance = l.range; }
    for (const s of this.pool) {
      if (!s.lamp) { s.light.intensity = 0; continue; }
      if (want.has(s.lamp)) s.k = this._snap ? 1 : Math.min(1, s.k + dt * 8);
      s.light.position.copy(s.lamp.pos); s.light.intensity = s.lamp.intensity * s.k * (s.lamp.noEvents ? 1 : gm);
    }
    this._snap = false; this._pins();
    // render culling: an active area whose bounds are far from the camera is not drawn (its colliders, floors and zones stay)
    for (const a of this.active) { if (!a.bounds) { a.group.updateMatrixWorld(true); a.bounds = new THREE.Box3().setFromObject(a.group); } const near = a.bounds.distanceToPoint(cp) < (a.cullDist ?? 45); if (a.group.visible !== near) a.group.visible = near; }
    for (const a of this.active) for (const u of a.updaters) u(dt);
    this.updateZone(_zp.copy(pp).setY(pp.y + 1));
  }
}
