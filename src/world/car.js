// 1990s American four-door sedan, built for this game: a body from extruded side profiles (wheel arches, hood and trunk
// lines, a shoulder at the beltline), quad headlamps, an egg-crate grille, wrap-around tail lamps, chrome trim, hubcaps;
// inside a moulded dashboard with a lit cluster, radio and the clock "23:47", bucket seats, door cards, headliner and
// visors. Rain beads on every window; the wipers sweep the windshield and clear exactly what their blades pass over.
// Car faces -Z, origin at ground centre. Driver sits at x = -0.4 (US left-hand drive). The driver's door is its own
// hinged group (door.open(k)). Static parts are merged per material at the end (few draw calls).
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { mat, flat, glow, boxGeo, labelTex, labelMat, canvasMat } from '../engine/textures.js';
import { GlassRain } from './glassrain.js';

const PI = Math.PI;
const XB = 0.9, XG = 0.875, XW = 0.862; // body side, greenhouse (pillars, roof edge), side glass
const DZ0 = -0.62, DZ1 = 0.38; // the driver's door: front (hinge) and rear edge
const FW = -1.45, RW = 1.45, AR = 0.43, AXY = 0.32; // wheel centres (z), arch radius, axle height

const M = (m) => (typeof m === 'string' ? mat(m) : Array.isArray(m) ? mat(m[0], { color: m[1] }) : m);
const B = (g, w, h, d, x, y, z, m, o = {}) => {
  const mm = M(m), unit = mm.map && mm.map.isCanvasTexture; // canvas textures cover each face once
  const mesh = new THREE.Mesh(unit ? new THREE.BoxGeometry(w, h, d) : boxGeo(w, h, d, o.texel ?? 1.5), mm);
  mesh.position.set(x, y, z); if (o.rx || o.ry || o.rz) mesh.rotation.set(o.rx || 0, o.ry || 0, o.rz || 0, o.order || 'XYZ');
  mesh.castShadow = o.cast !== false; mesh.receiveShadow = true; if (o.keep) mesh.userData.keep = true; g.add(mesh); return mesh;
};
const C = (g, rt, rb, h, x, y, z, m, o = {}) => { // cylinder; o.ax: 'x' | 'z' lays it along that axis
  const mesh = new THREE.Mesh(new THREE.CylinderGeometry(rt, rb, h, o.seg ?? 10, 1, !!o.open, o.ts ?? 0, o.tl ?? PI * 2), M(m));
  mesh.position.set(x, y, z); if (o.ax === 'x') mesh.rotation.z = PI / 2; else if (o.ax === 'z') mesh.rotation.x = PI / 2; if (o.rx) mesh.rotation.x += o.rx; if (o.ry) mesh.rotation.y += o.ry;
  mesh.castShadow = o.cast !== false; mesh.receiveShadow = true; if (o.keep) mesh.userData.keep = true; g.add(mesh); return mesh;
};
// a box between two points (its long axis), section w (x) × d
const BAR = (g, a, b, w, d, m, o = {}) => {
  const dir = new THREE.Vector3().subVectors(b, a), len = dir.length(); dir.normalize();
  const mesh = new THREE.Mesh(boxGeo(w, len, d, 1.5), M(m)); mesh.position.addVectors(a, b).multiplyScalar(0.5);
  mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir); mesh.castShadow = o.cast !== false; mesh.receiveShadow = true; g.add(mesh); return mesh;
};
// side-view profile (car z, y) extruded across x from x1 - depth to x1
function sideExtrude(pts, x1, depth) {
  const sh = new THREE.Shape(pts.map(([z, y]) => new THREE.Vector2(z, y)));
  const g = new THREE.ExtrudeGeometry(sh, { depth, bevelEnabled: false, curveSegments: 6 });
  g.rotateY(-PI / 2); g.translate(x1, 0, 0); return g;
}
const RB = (g, w, h, d, x, y, z, m, r = 0.03, o = {}) => { // rounded box (seats, cushions)
  const mesh = new THREE.Mesh(new RoundedBoxGeometry(w, h, d, 2, r), M(m)); mesh.position.set(x, y, z); if (o.rx) mesh.rotation.x = o.rx;
  mesh.castShadow = o.cast !== false; mesh.receiveShadow = true; g.add(mesh); return mesh;
};
const MESH = (g, geo, m, o = {}) => { const mesh = new THREE.Mesh(geo, M(m)); mesh.castShadow = o.cast !== false; mesh.receiveShadow = true; g.add(mesh); return mesh; };

// ---- the body's side-view lines ----
const sstep = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
function topY(z) { // shoulder / hood edge / trunk edge
  if (z < -2.36) return 0.79 + 0.05 * sstep(-2.44, -2.36, z);
  if (z < -1.0) return 0.84 + 0.105 * sstep(-2.36, -1.0, z);
  if (z < -0.94) return 0.945 + 0.04 * sstep(-1.0, -0.94, z);
  if (z < 2.3) return 0.985 - 0.01 * sstep(1.4, 2.3, z);
  return 0.975 - 0.085 * sstep(2.3, 2.44, z);
}
function botY(z) { // rocker with the wheel arches cut out
  for (const zc of [FW, RW]) { const dz = z - zc; if (Math.abs(dz) < AR) return AXY + Math.sqrt(AR * AR - dz * dz) * 1.02; }
  return Math.abs(z) > 1.9 ? 0.31 : 0.27;
}
function sideProfile(z0, z1) {
  const zs = []; for (let z = z0; z < z1; z += 0.04) zs.push(z); zs.push(z1);
  for (const zc of [FW, RW]) for (const e of [zc - AR + 0.0005, zc + AR - 0.0005]) if (e > z0 && e < z1) zs.push(e);
  zs.sort((a, b) => a - b);
  return [...zs.map((z) => [z, topY(z)]), ...zs.slice().reverse().map((z) => [z, botY(z)])];
}

// ---- small canvas textures ----
function cvTex(w, h, draw, linear = false) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d'); draw(x, w, h);
  const t = new THREE.CanvasTexture(c); t.magFilter = linear ? THREE.LinearFilter : THREE.NearestFilter; t.minFilter = THREE.NearestMipmapLinearFilter; t.generateMipmaps = true; t.colorSpace = THREE.SRGBColorSpace; return t;
}
function clockTexture(text = '23:47') {
  const c = document.createElement('canvas'); c.width = 64; c.height = 24; const x = c.getContext('2d');
  x.fillStyle = '#080400'; x.fillRect(0, 0, 64, 24); x.fillStyle = '#ff9a20'; x.font = 'bold 17px monospace'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(text, 32, 13);
  const t = new THREE.CanvasTexture(c); t.magFilter = THREE.NearestFilter; t.minFilter = THREE.NearestFilter; t.generateMipmaps = false; t.colorSpace = THREE.SRGBColorSpace; return t;
}
const clusterTex = () => cvTex(128, 48, (x) => {
  x.fillStyle = '#0a0a08'; x.fillRect(0, 0, 128, 48);
  const dial = (cx, r, n) => { x.strokeStyle = '#d8d0b0'; x.lineWidth = 1.5; x.beginPath(); x.arc(cx, 27, r, PI * 0.8, PI * 2.2); x.stroke(); for (let i = 0; i <= n; i++) { const a = PI * 0.8 + (i / n) * PI * 1.4; x.beginPath(); x.moveTo(cx + Math.cos(a) * (r - 1), 27 + Math.sin(a) * (r - 1)); x.lineTo(cx + Math.cos(a) * (r - (i % 2 ? 3 : 5)), 27 + Math.sin(a) * (r - (i % 2 ? 3 : 5))); x.stroke(); } x.strokeStyle = '#ff5a30'; x.lineWidth = 2; x.beginPath(); x.moveTo(cx, 27); x.lineTo(cx + Math.cos(PI * 0.92) * (r - 4), 27 + Math.sin(PI * 0.92) * (r - 4)); x.stroke(); x.fillStyle = '#303028'; x.beginPath(); x.arc(cx, 27, 3, 0, 7); x.fill(); };
  dial(30, 20, 12); dial(98, 20, 8); x.fillStyle = '#d8d0b0'; x.font = '6px monospace'; x.fillText('MPH', 24, 42); x.fillText('RPM', 92, 42);
  x.fillStyle = '#a88a30'; x.fillRect(56, 8, 16, 5); x.fillStyle = '#30c050'; x.fillRect(57, 18, 5, 4); x.fillRect(66, 18, 5, 4); x.fillStyle = '#c03020'; x.fillRect(60, 28, 8, 4);
  x.fillStyle = '#d8d0b0'; x.fillRect(56, 38, 16, 1); x.fillRect(56, 38, 1 + 9, 4);
}, true);
const hubTex = () => cvTex(64, 64, (x) => {
  const g = x.createRadialGradient(32, 26, 4, 32, 32, 32); g.addColorStop(0, '#f0f2f0'); g.addColorStop(0.7, '#a8acac'); g.addColorStop(1, '#5a5e60'); x.fillStyle = g; x.fillRect(0, 0, 64, 64);
  for (let i = 0; i < 12; i++) { const a = i / 12 * PI * 2; x.save(); x.translate(32, 32); x.rotate(a); x.fillStyle = '#2a2c2e'; x.fillRect(12, -2.2, 15, 4.4); x.fillStyle = '#e8eaea'; x.fillRect(12, -2.2, 15, 1); x.restore(); }
  x.strokeStyle = '#5a5e60'; x.lineWidth = 2; x.beginPath(); x.arc(32, 32, 29, 0, 7); x.stroke(); x.beginPath(); x.arc(32, 32, 10, 0, 7); x.stroke();
  x.fillStyle = '#c8ccca'; x.beginPath(); x.arc(32, 32, 8, 0, 7); x.fill(); x.fillStyle = '#4a5a8a'; x.beginPath(); x.arc(32, 32, 3.5, 0, 7); x.fill();
}, true);
const grilleTex = () => cvTex(128, 32, (x) => { x.fillStyle = '#0c0c0c'; x.fillRect(0, 0, 128, 32); x.fillStyle = '#6a6e70'; for (let y = 2; y < 32; y += 6) x.fillRect(0, y, 128, 2); for (let i = 4; i < 128; i += 10) x.fillRect(i, 0, 2, 32); x.fillStyle = '#b8bcbc'; for (let y = 2; y < 32; y += 6) x.fillRect(0, y, 128, 1); });
const lensTex = (base, line) => cvTex(32, 16, (x) => { x.fillStyle = base; x.fillRect(0, 0, 32, 16); x.fillStyle = line; for (let i = 1; i < 32; i += 3) x.fillRect(i, 0, 1, 16); for (let j = 3; j < 16; j += 5) x.fillRect(0, j, 32, 1); });
const tailTex = () => cvTex(64, 16, (x) => { x.fillStyle = '#7a0c08'; x.fillRect(0, 0, 64, 16); x.fillStyle = '#a01810'; for (let i = 0; i < 64; i += 4) for (let j = 0; j < 16; j += 4) x.fillRect(i + 1, j + 1, 2, 2); x.fillStyle = '#c08a30'; x.fillRect(48, 0, 16, 16); x.fillStyle = '#d0d0c8'; x.fillRect(40, 0, 8, 16); x.fillStyle = '#ffffff22'; x.fillRect(0, 1, 64, 2); });
const grid = (bg, fg, step = 3) => cvTex(32, 32, (x) => { x.fillStyle = bg; x.fillRect(0, 0, 32, 32); x.fillStyle = fg; for (let i = 1; i < 32; i += step) for (let j = 1; j < 32; j += step) x.fillRect(i, j, 1, 1); });
const velourTex = (col, pleats) => cvTex(32, 64, (x) => { // soft velour: fine nap noise, and on the cushions horizontal channels
  x.fillStyle = col; x.fillRect(0, 0, 32, 64); for (let i = 0; i < 700; i++) { x.fillStyle = Math.random() < 0.5 ? `rgba(0,0,0,${Math.random() * 0.09})` : `rgba(255,240,220,${Math.random() * 0.05})`; x.fillRect(Math.random() * 32, Math.random() * 64, 1, 1); }
  if (pleats) for (let y = 5; y < 64; y += 9) { x.fillStyle = 'rgba(0,0,0,0.2)'; x.fillRect(0, y, 32, 1); x.fillStyle = 'rgba(0,0,0,0.07)'; x.fillRect(0, y + 1, 32, 1); x.fillStyle = 'rgba(255,240,220,0.04)'; x.fillRect(0, y - 2, 32, 2); }
}, true);
const texMat = (t, color = 0xffffff, o = {}) => canvasMat(t, { color, ...o });

// place a frame group on a pane given its bottom-centre and top-centre points and its right direction (normal = inward)
function frameAt(bottom, top, right) {
  const up = new THREE.Vector3().subVectors(top, bottom).normalize(), r = right.clone().normalize(), n = new THREE.Vector3().crossVectors(r, up).normalize();
  const g = new THREE.Group(); g.position.addVectors(bottom, top).multiplyScalar(0.5); g.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(r, up, n)); g.userData.len = bottom.distanceTo(top); return g;
}
// a flat polygon in a pane's local plane with uv over the rectangle [-pw/2, pw/2] × [-ph/2, ph/2]
function polyGeo(pts, pw, ph) {
  const g = new THREE.ShapeGeometry(new THREE.Shape(pts.map(([x, y]) => new THREE.Vector2(x, y)))); const p = g.attributes.position, uv = g.attributes.uv;
  for (let i = 0; i < p.count; i++) uv.setXY(i, p.getX(i) / pw + 0.5, p.getY(i) / ph + 0.5); return g;
}

// merge the static meshes directly under `g` per material (and shadow flag); keep the ones marked userData.keep
function mergeStatic(g) {
  const by = new Map();
  for (const m of [...g.children]) { if (!m.isMesh || m.userData.keep || m.material.transparent) continue; const k = m.material.uuid + (m.castShadow ? 'c' : 'n'); if (!by.has(k)) by.set(k, []); by.get(k).push(m); }
  for (const arr of by.values()) {
    if (arr.length < 2) continue;
    const geos = arr.map((m) => { m.updateMatrix(); let q = m.geometry.index ? m.geometry.toNonIndexed() : m.geometry.clone(); for (const n of Object.keys(q.attributes)) if (n !== 'position' && n !== 'normal' && n !== 'uv') q.deleteAttribute(n); if (!q.attributes.uv) q.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(q.attributes.position.count * 2), 2)); q.applyMatrix4(m.matrix); return q; });
    const geo = mergeGeometries(geos, false); geos.forEach((q) => q.dispose()); if (!geo) continue;
    const mm = new THREE.Mesh(geo, arr[0].material); mm.castShadow = arr[0].castShadow; mm.receiveShadow = true; g.add(mm); for (const m of arr) g.remove(m);
  }
}

export function buildCar(area, o = {}) {
  const car = new THREE.Group(); car.position.set(o.x ?? 0, 0, o.z ?? 0); car.rotation.y = o.ry ?? 0;
  const paint = ['carPaint', 0x50687a], paintS = ['carPaint', 0x445a6a], chrome = flat(0xa8acae), chromeD = flat(0x7a7e80), trimBlack = flat(0x161616), rubber = flat(0x0e0e0e);
  const plastic = ['plastic', 0x3a3834], plasticD = ['plastic', 0x24231f], cloth = texMat(velourTex('#544a3e', true)), velour = texMat(velourTex('#4e453a', false)), clothPlain = ['fabric', 0x5c5446], carpetM = ['carpet', 0x3c3430], headM = ['fabric', 0xb0a890];
  // the driver's door: everything of the left front door goes in here, built in car coordinates shifted to the hinge
  const dg = new THREE.Group(); dg.position.set(-XB, 0, DZ0); car.add(dg);
  const inDoor = (x, z) => x < -0.75 && z > DZ0 && z < DZ1;
  const P = (x, z) => (inDoor(x, z) ? [dg, x + XB, z - DZ0] : [car, x, z]); // which group a part at (x, z) belongs to, and its local x, z
  const PB = (w, h, d, x, y, z, m, o2) => { const [g, lx, lz] = P(x, z); return B(g, w, h, d, lx, y, lz, m, o2); };

  // ================= body =================
  for (const s of [-1, 1]) for (const [z0, z1] of [[-2.44, DZ0], [DZ0, DZ1], [DZ1, 1.0], [1.0, 2.44]]) {
    const geo = sideExtrude(sideProfile(z0, z1), s > 0 ? XB : -XB + 0.035, 0.035);
    if (s < 0 && z0 === DZ0) { geo.translate(XB, 0, -DZ0); MESH(dg, geo, paint); } else MESH(car, geo, paint);
  }
  // engine bay and hood (full width above the wheel wells, narrower between them), trunk likewise; front/rear corners
  const hoodPts = [[-2.44, 0.74], [-2.44, 0.79], [-2.4, 0.825], [-2.36, 0.84], ...[-2.2, -1.9, -1.6, -1.3].map((z) => [z, topY(z)]), [-1.0, 0.945], [-0.955, 0.945], [-0.955, 0.74]];
  MESH(car, sideExtrude(hoodPts, XB - 0.035, 2 * (XB - 0.035)), paint);
  MESH(car, sideExtrude([[-2.42, 0.3], [-2.44, 0.42], [-2.44, 0.74], [-0.955, 0.74], [-0.955, 0.3]], 0.62, 1.24), paintS);
  const trunkPts = [[1.36, 0.74], [1.36, topY(1.36)], ...[1.7, 2.0, 2.3, 2.36, 2.4].map((z) => [z, topY(z)]), [2.44, 0.89], [2.44, 0.74]];
  MESH(car, sideExtrude(trunkPts, XB - 0.035, 2 * (XB - 0.035)), paint);
  MESH(car, sideExtrude([[1.2, 0.3], [1.2, 0.74], [2.44, 0.74], [2.44, 0.42], [2.42, 0.3]], 0.62, 1.24), paintS);
  for (const s of [-1, 1]) { B(car, 0.25, 0.44, 0.5, s * 0.74, 0.52, -2.19, paintS); B(car, 0.25, 0.44, 0.48, s * 0.74, 0.52, 2.18, paintS); }
  // wheel-well liners, underbody, floor pan, firewall
  const liner = flat(0x0c0c0c, { side: THREE.DoubleSide }); for (const s of [-1, 1]) for (const zc of [FW, RW]) C(car, AR - 0.01, AR - 0.01, 0.28, s * 0.74, AXY, zc, liner, { ax: 'x', open: true, ts: -0.1, tl: PI + 0.2, seg: 12, cast: false });
  B(car, 1.72, 0.04, 4.7, 0, 0.26, 0, trimBlack, { cast: false });
  B(car, 1.73, 0.05, 2.32, 0, 0.33, 0.2, ['metalDark', 0x2a2a28], { cast: false });
  B(car, 1.73, 0.62, 0.03, 0, 0.64, -0.95, plasticD, { cast: false });
  // greenhouse: roof (rounded edges), pillars, cowl
  { const sh = new THREE.Shape([[-XG, 1.475], [XG, 1.475], [XG, 1.505], [XG - 0.025, 1.535], [XG - 0.12, 1.552], [0, 1.56], [-XG + 0.12, 1.552], [-XG + 0.025, 1.535], [-XG, 1.505]].map(([x, y]) => new THREE.Vector2(x, y)));
    const rg = new THREE.ExtrudeGeometry(sh, { depth: 1.7, bevelEnabled: false }); rg.translate(0, 0, -0.68); MESH(car, rg, paint); }
  for (const s of [-1, 1]) {
    const x = s * (XG - 0.0175);
    BAR(car, new THREE.Vector3(x, 0.955, -0.95), new THREE.Vector3(x, 1.49, -0.635), 0.035, 0.07, paint); // A-pillar (outside, body colour)
    BAR(car, new THREE.Vector3(s * (XG - 0.05), 0.98, -0.9), new THREE.Vector3(s * (XG - 0.05), 1.47, -0.6), 0.03, 0.09, plastic, { cast: false }); // A-pillar trim (inside)
    B(car, 0.035, 0.5, 0.09, x, 1.23, 0.425, trimBlack); B(car, 0.04, 0.5, 0.12, s * (XG - 0.055), 1.22, 0.425, plastic, { cast: false }); // B-pillar, its trim
    MESH(car, sideExtrude([[0.98, 0.985], [1.37, 0.985], [1.03, 1.478], [0.98, 1.478]], s > 0 ? XG : -XG + 0.035, 0.035), paint); // C-pillar
    MESH(car, sideExtrude([[0.98, 0.985], [1.3, 0.985], [1.0, 1.46], [0.98, 1.46]], s > 0 ? XG - 0.035 : -XG + 0.075, 0.04), headM, { cast: false }); // its inside
    for (const [z0, z1] of [[-0.95, DZ0], [DZ0, DZ1], [DZ1, 1.37]]) PB(0.012, 0.016, z1 - z0 - 0.004, s * (XB + 0.002), 0.988, (z0 + z1) / 2, chrome, { cast: false }); // belt-line chrome (cut at the door)
    B(car, 0.012, 0.014, 1.68, s * (XG + 0.004), 1.482, 0.17, chrome, { cast: false }); // drip rail
  }
  B(car, 1.72, 0.03, 0.1, 0, 0.948, -0.985, trimBlack, { cast: false }); for (let i = 0; i < 14; i++) B(car, 0.05, 0.004, 0.06, -0.6 + i * 0.09, 0.964, -0.985, flat(0x060606), { cast: false }); // cowl with vents
  // windshield / rear window frames (rubber)
  BAR(car, new THREE.Vector3(-0.84, 1.505, -0.648), new THREE.Vector3(0.84, 1.505, -0.648), 0.03, 0.02, rubber, { cast: false });
  BAR(car, new THREE.Vector3(-0.83, 0.992, 1.37), new THREE.Vector3(0.83, 0.992, 1.37), 0.03, 0.02, chrome, { cast: false });
  // seams, molding, handles, mirrors, markers, fuel door, antenna, emblems
  for (const s of [-1, 1]) {
    for (const z of [DZ0, DZ1 + 0.005, 1.0]) { const lo = botY(z) + 0.02, hi = 0.975; PB(0.004, hi - lo, 0.005, s * (XB + 0.002), (lo + hi) / 2, z, flat(0x080808), { cast: false }); }
    for (const [z0, z1] of [[-0.98, DZ0], [DZ0 + 0.01, DZ1 - 0.01], [DZ1 + 0.015, 0.99]]) { PB(0.014, 0.045, z1 - z0 - 0.01, s * (XB + 0.006), 0.6, (z0 + z1) / 2, rubber, { cast: false }); PB(0.016, 0.006, z1 - z0 - 0.01, s * (XB + 0.008), 0.605, (z0 + z1) / 2, chrome, { cast: false }); }
    for (const z of [0.22, 0.86]) { PB(0.012, 0.03, 0.13, s * (XB + 0.006), 0.9, z, chrome, { cast: false }); PB(0.006, 0.04, 0.15, s * (XB + 0.002), 0.9, z, flat(0x0a0a0a), { cast: false }); }
    PB(0.012, 0.03, 0.03, s * (XB + 0.006), 0.92, 0.31, chromeD, { cast: false }); // key lock
    // mirror on a sail panel at the front of the door
    PB(0.03, 0.13, 0.12, s * (XB - 0.01), 1.04, -0.56, trimBlack); PB(0.12, 0.05, 0.05, s * (XB + 0.05), 1.06, -0.55, trimBlack);
    PB(0.2, 0.12, 0.075, s * (XB + 0.13), 1.07, -0.54, paint); PB(0.18, 0.1, 0.004, s * (XB + 0.13), 1.07, -0.5, flat(0x8a9aa2), { cast: false });
    B(car, 0.01, 0.04, 0.08, s * (XB + 0.004), 0.7, -2.1, flat(0xd08020), { cast: false }); B(car, 0.01, 0.04, 0.08, s * (XB + 0.004), 0.78, 2.15, flat(0x8a1810), { cast: false });
  }
  B(car, 0.006, 0.14, 0.17, XB + 0.003, 0.86, 1.72, paintS, { cast: false }); B(car, 0.004, 0.005, 0.17, XB + 0.005, 0.79, 1.72, flat(0x080808), { cast: false });
  C(car, 0.004, 0.006, 0.85, 0.78, 1.37, -1.15, chromeD, { cast: false, seg: 4 }); C(car, 0.02, 0.02, 0.02, 0.78, 0.955, -1.15, chrome, { seg: 6 });
  B(car, 0.08, 0.025, 0.04, 0, 0.84, -2.4, chrome, { cast: false }); B(car, 0.14, 0.035, 0.006, 0.55, 0.86, 2.447, chrome, { cast: false }); // hood ornament, trunk script
  // hood and trunk lid seams
  B(car, 1.68, 0.005, 0.005, 0, 0.947, -1.0, flat(0x080808), { cast: false }); B(car, 1.68, 0.005, 0.005, 0, 0.986, 1.37, flat(0x080808), { cast: false });

  // ================= front & rear =================
  const hlOn = new THREE.MeshBasicMaterial({ map: lensTex('#fff4d6', '#e0d0a8'), color: 0xffffff }), hlOff = texMat(lensTex('#9aa4a6', '#7a8486')), tlOn = new THREE.MeshBasicMaterial({ map: tailTex(), color: 0xffffff }), tlOff = texMat(tailTex(), 0x6a6a6a);
  const hl = [], tl = [];
  for (const s of [-1, 1]) {
    for (const x of [0.45, 0.66]) { B(car, 0.19, 0.13, 0.03, s * x, 0.7, -2.445, chrome, { cast: false }); hl.push(B(car, 0.16, 0.1, 0.01, s * x, 0.7, -2.462, hlOff, { cast: false, keep: true })); }
    B(car, 0.05, 0.13, 0.16, s * (XB - 0.02), 0.7, -2.37, texMat(lensTex('#d88a20', '#a86010')), { cast: false }); // wrap-around corner lamp
    B(car, 0.3, 0.05, 0.02, s * 0.58, 0.508, -2.556, texMat(lensTex('#d89a30', '#a86a10')), { cast: false }); // parking lamp in the bumper
    tl.push(B(car, 0.5, 0.15, 0.02, s * 0.62, 0.8, 2.448, tlOff, { cast: false, keep: true, ry: s > 0 ? PI : 0 })); B(car, 0.52, 0.17, 0.015, s * 0.62, 0.8, 2.441, chrome, { cast: false });
    B(car, 0.03, 0.15, 0.14, s * (XB - 0.005), 0.8, 2.37, texMat(tailTex(), 0x9a9a9a), { cast: false });
  }
  B(car, 0.64, 0.17, 0.02, 0, 0.69, -2.448, texMat(grilleTex()), { cast: false }); // grille
  for (const [w, h, y] of [[0.68, 0.016, 0.783], [0.68, 0.016, 0.597]]) B(car, w, h, 0.03, 0, y, -2.45, chrome, { cast: false });
  for (const s of [-1, 1]) B(car, 0.016, 0.2, 0.03, s * 0.332, 0.69, -2.45, chrome, { cast: false });
  { const e = new THREE.Mesh(new THREE.CircleGeometry(0.035, 10), chrome); e.position.set(0, 0.69, -2.462); e.rotation.y = PI; e.scale.y = 0.6; car.add(e); }
  // bumpers: body-colour covers, a black rub strip with a chrome line, wrapping round the corners
  for (const [z, s] of [[-2.49, -1], [2.49, 1]]) {
    B(car, 1.8, 0.2, 0.12, 0, 0.42, z, paintS); B(car, 1.84, 0.055, 0.13, 0, 0.45, z + s * 0.006, rubber, { cast: false }); B(car, 1.84, 0.008, 0.135, 0, 0.465, z + s * 0.007, chrome, { cast: false });
    for (const sx of [-1, 1]) { B(car, 0.12, 0.2, 0.26, sx * 0.86, 0.42, z - s * 0.12, paintS); B(car, 0.125, 0.055, 0.27, sx * 0.865, 0.45, z - s * 0.12, rubber, { cast: false }); }
    B(car, 1.0, 0.05, 0.02, 0, 0.34, z + s * 0.06, flat(0x0a0a0a), { cast: false });
  }
  const plateTex = labelTex(['ILLINOIS', '4H2 9317'], { w: 128, h: 64, bg: '#cfc9a8', fg: '#2a3a6a', size: 16 });
  for (const [z, ry, y] of [[2.466, 0, 0.6], [-2.572, PI, 0.4]]) { B(car, 0.36, 0.19, 0.012, 0, y, z + (ry ? 0.008 : -0.008), chromeD, { cast: false }); const pl = new THREE.Mesh(new THREE.PlaneGeometry(0.34, 0.17), labelMat(plateTex)); pl.position.set(0, y, z); pl.rotation.y = ry; car.add(pl); }
  B(car, 0.64, 0.2, 0.02, 0, 0.6, 2.443, paintS, { cast: false }); // plate recess panel
  C(car, 0.032, 0.032, 0.2, -0.55, 0.29, 2.5, chromeD, { ax: 'z', seg: 8 }); C(car, 0.022, 0.022, 0.21, -0.55, 0.29, 2.5, flat(0x080808), { ax: 'z', seg: 8, cast: false }); // tail pipe
  const spots = [0].map(() => { const sp = new THREE.SpotLight(0xfff0d0, 0, 30, 0.6, 0.7, 1.1); sp.position.set(0, 0.8, -2.3); sp.target.position.set(0, 0.2, -14); car.add(sp, sp.target); return sp; });

  // ================= wheels =================
  const hubM = texMat(hubTex()), sideM = texMat(cvTex(32, 32, (x) => { x.fillStyle = '#141414'; x.fillRect(0, 0, 32, 32); x.fillStyle = '#1e1e1e'; for (let i = 0; i < 32; i += 4) x.fillRect(i, 0, 2, 32); }));
  for (const sx of [-1, 1]) for (const z of [FW, RW]) {
    const x = sx * 0.79; C(car, 0.32, 0.32, 0.2, x, AXY, z, sideM, { ax: 'x', seg: 18 }); C(car, 0.3, 0.3, 0.205, x, AXY, z, rubber, { ax: 'x', seg: 18, cast: false });
    const hc = new THREE.Mesh(new THREE.CircleGeometry(0.205, 18), hubM); hc.position.set(sx * 0.9015, AXY, z); hc.rotation.y = sx * PI / 2; car.add(hc);
    C(car, 0.21, 0.22, 0.012, sx * 0.895, AXY, z, chromeD, { ax: 'x', seg: 18, cast: false });
  }

  // ================= glass =================
  const glassM = new THREE.MeshBasicMaterial({ color: 0x1c282e, transparent: true, opacity: 0.22, depthWrite: false, fog: false, side: THREE.DoubleSide });
  const rain = new THREE.Group(); car.add(rain); const panes = [];
  const pane = (fr, gr, geo, parent) => { (parent || car).add(fr); const gl = new THREE.Mesh(geo || new THREE.PlaneGeometry(gr.pw, gr.ph), glassM); gl.renderOrder = 1; fr.add(gl); const rm = gr.mesh(geo); rm.position.z = -0.004; fr.add(rm); panes.push(gr); return fr; };
  // windshield (bottom 0.925 / -0.958 → top 1.505 / -0.642, as wide as the pillars)
  const wsF = frameAt(new THREE.Vector3(0, 0.925, -0.958), new THREE.Vector3(0, 1.505, -0.642), new THREE.Vector3(1, 0, 0)); const WSW = 1.7, WSH = wsF.userData.len;
  const wsRain = new GlassRain({ w: 384, h: Math.round(384 * WSH / WSW), pw: WSW, ph: WSH, count: 260, rate: 46, fps: 24 }); pane(wsF, wsRain); rain.add(wsF);
  const rwF = frameAt(new THREE.Vector3(0, 0.99, 1.37), new THREE.Vector3(0, 1.485, 1.025), new THREE.Vector3(-1, 0, 0)); const RWW = 1.66, RWH = rwF.userData.len;
  pane(rwF, new GlassRain({ w: 256, h: Math.round(256 * RWH / RWW), pw: RWW, ph: RWH, count: 70, rate: 8, fps: 10 })); rain.add(rwF);
  // side windows (front: the slanted edge follows the A-pillar)
  for (const s of [-1, 1]) {
    const right = new THREE.Vector3(0, 0, s); // the frame's normal (right × up) points into the car
    for (const [z0, z1, front] of [[-0.9, DZ1 - 0.01, true], [0.47, 0.98, false]]) {
      const zc = (z0 + z1) / 2, yb = 0.99, yt = 1.47, ph = yt - yb, pw = z1 - z0;
      const fr = frameAt(new THREE.Vector3(s * XW, yb, zc), new THREE.Vector3(s * XW, yt, zc), right);
      const L = (z) => s * (z - zc); // car z -> pane x
      const pts = front ? [[L(-0.892), -ph / 2], [L(z1), -ph / 2], [L(z1), ph / 2], [L(-0.6), ph / 2]] : [[L(z0), -ph / 2], [L(z1), -ph / 2], [L(z1), ph / 2], [L(z0), ph / 2]];
      const geo = polyGeo(pts, pw, ph), gr = new GlassRain({ w: Math.round(pw * 220), h: Math.round(ph * 220), pw, ph, count: 40, rate: 5, fps: 10 });
      if (s < 0 && front) { fr.position.x += XB; fr.position.z -= DZ0; pane(fr, gr, geo, dg); } else { pane(fr, gr, geo); rain.add(fr); }
    }
  }
  // wipers: in the windshield's own frame; each pivots on the cowl below the glass and its blade covers radii r0..r1
  const WIP = [{ px: -0.5, py: -WSH / 2 - 0.07, r0: 0.12, r1: 0.69, a0: 0.06, a1: 2.02 }, { px: 0.16, py: -WSH / 2 - 0.07, r0: 0.12, r1: 0.63, a0: 0.06, a1: 1.95 }];
  const wipM = new THREE.MeshLambertMaterial({ color: 0x5a5e62, emissive: 0x15171a }); // satin dark metal with a wet sheen: reads against the night
  const wipers = WIP.map((w) => {
    const p = new THREE.Group(); p.position.set(w.px, w.py, -0.02); wsF.add(p);
    C(p, 0.016, 0.016, 0.03, 0, 0, 0, wipM, { ax: 'z', seg: 8, cast: false });
    const arm = BAR(p, new THREE.Vector3(0, 0, -0.012), new THREE.Vector3((w.r0 + w.r1) / 2, 0, 0.004), 0.024, 0.012, wipM, { cast: false });
    B(p, w.r1 - w.r0, 0.026, 0.016, (w.r0 + w.r1) / 2, 0, 0.004, wipM, { cast: false }); B(p, w.r1 - w.r0, 0.004, 0.005, (w.r0 + w.r1) / 2, 0, 0.0125, rubber, { cast: false });
    for (const k of [0.25, 0.75]) B(p, 0.012, 0.02, 0.018, w.r0 + (w.r1 - w.r0) * k, 0, 0.004, wipM, { cast: false });
    p.rotation.z = w.a0; return { ...w, p, arm };
  });

  // ================= interior =================
  // dashboard: a moulded profile across the car, an instrument binnacle, centre stack, glovebox, vents
  const dashPts = [[-0.95, 0.62], [-0.95, 0.9], [-0.885, 1.045], [-0.7, 1.065], [-0.52, 1.06], [-0.47, 1.05], [-0.445, 1.03], [-0.43, 0.96], [-0.41, 0.82], [-0.45, 0.72], [-0.6, 0.66]]; // its top stays well below the eyes
  MESH(car, sideExtrude(dashPts, 0.835, 1.67), plastic);
  for (const x of [-0.75, 0.75]) { B(car, 0.1, 0.055, 0.02, x, 0.99, -0.442, trimBlack, { cast: false }); for (let i = 0; i < 3; i++) B(car, 0.09, 0.005, 0.022, x, 0.975 + i * 0.015, -0.44, flat(0x4a4a46), { cast: false }); }
  for (const x of [-0.08, 0.08]) { B(car, 0.13, 0.045, 0.02, x, 1.015, -0.318, trimBlack, { cast: false }); for (let i = 0; i < 3; i++) B(car, 0.12, 0.005, 0.022, x, 1.002 + i * 0.013, -0.316, flat(0x4a4a46), { cast: false }); }
  B(car, 0.42, 0.06, 0.16, -0.4, 1.075, -0.5, plasticD); B(car, 0.42, 0.13, 0.03, -0.4, 1.0, -0.43, plasticD, { cast: false }); // binnacle hood + its face
  const cl = new THREE.Mesh(new THREE.PlaneGeometry(0.34, 0.12), new THREE.MeshBasicMaterial({ map: clusterTex(), color: 0xb8a888 })); cl.position.set(-0.4, 1.0, -0.412); cl.rotation.x = -0.12; car.add(cl);
  B(car, 0.36, 0.42, 0.1, 0, 0.83, -0.37, plasticD); // centre stack
  const clockM = new THREE.MeshBasicMaterial({ map: clockTexture('23:47') }); const clock = new THREE.Mesh(new THREE.PlaneGeometry(0.15, 0.055), clockM); clock.position.set(0, 0.965, -0.318); car.add(clock);
  B(car, 0.17, 0.06, 0.006, 0, 0.965, -0.322, trimBlack, { cast: false });
  B(car, 0.32, 0.09, 0.012, 0, 0.885, -0.318, flat(0x1a1a18), { cast: false }); // radio face
  const radioDisp = new THREE.Mesh(new THREE.PlaneGeometry(0.11, 0.022), new THREE.MeshBasicMaterial({ color: 0x9a6020 })); radioDisp.position.set(0, 0.903, -0.311); car.add(radioDisp);
  B(car, 0.13, 0.008, 0.004, 0, 0.877, -0.311, flat(0x050505), { cast: false }); // cassette slot
  for (let i = 0; i < 5; i++) B(car, 0.018, 0.01, 0.008, -0.05 + i * 0.025, 0.857, -0.31, flat(0x6a6a64), { cast: false });
  for (const x of [-0.125, 0.125]) { C(car, 0.017, 0.017, 0.022, x, 0.885, -0.305, flat(0x2a2a28), { ax: 'z', seg: 10, cast: false }); B(car, 0.003, 0.012, 0.003, x, 0.893, -0.293, flat(0xd8d8d0), { cast: false }); }
  B(car, 0.3, 0.07, 0.01, 0, 0.79, -0.318, flat(0x1a1a18), { cast: false }); for (const x of [-0.09, 0, 0.09]) { B(car, 0.06, 0.006, 0.006, x, 0.79, -0.312, flat(0x050505), { cast: false }); B(car, 0.012, 0.018, 0.012, x - 0.01, 0.79, -0.306, flat(0x8a8a84), { cast: false }); }
  B(car, 0.12, 0.04, 0.01, 0, 0.715, -0.318, flat(0x2a2a26), { cast: false }); B(car, 0.025, 0.025, 0.01, 0.11, 0.715, -0.318, flat(0x9a2a20), { cast: false }); // ashtray, hazard switch
  B(car, 0.46, 0.17, 0.02, 0.48, 0.9, -0.418, plastic, { cast: false }); B(car, 0.07, 0.02, 0.012, 0.48, 0.96, -0.405, chromeD, { cast: false }); B(car, 0.48, 0.004, 0.02, 0.48, 0.81, -0.418, flat(0x101010), { cast: false }); // glovebox
  // steering wheel (hands hold it: keep its transform), column, stalks, ignition with keys
  const wheel = new THREE.Mesh(new THREE.TorusGeometry(0.17, 0.018, 6, 18), flat(0x1c1c1a)); wheel.position.set(-0.4, 0.98, -0.24); wheel.rotation.x = -0.75; car.add(wheel); wheel.userData.keep = true;
  { const wg = new THREE.Group(); wg.position.copy(wheel.position); wg.rotation.x = wheel.rotation.x; car.add(wg);
    B(wg, 0.13, 0.1, 0.05, 0, -0.005, 0, plasticD); B(wg, 0.11, 0.08, 0.008, 0, -0.005, 0.028, flat(0x2a2a28), { cast: false }); B(wg, 0.03, 0.02, 0.004, 0, -0.005, 0.033, chromeD, { cast: false });
    for (const s of [-1, 1]) B(wg, 0.11, 0.028, 0.02, s * 0.11, -0.01, 0, plasticD); B(wg, 0.03, 0.12, 0.02, 0, -0.1, 0, plasticD); }
  { const a = new THREE.Vector3(-0.4, 0.98, -0.24), dir = new THREE.Vector3(0, -0.68, -0.73); const b = a.clone().addScaledVector(dir, 0.3);
    BAR(car, a.clone().addScaledVector(dir, 0.04), b, 0.075, 0.075, plasticD); BAR(car, a.clone().addScaledVector(dir, 0.06), a.clone().addScaledVector(dir, 0.14), 0.1, 0.09, plasticD);
    const sp = a.clone().addScaledVector(dir, 0.1); BAR(car, sp.clone().add(new THREE.Vector3(-0.04, 0, 0)), sp.clone().add(new THREE.Vector3(-0.2, -0.02, 0.02)), 0.012, 0.012, plasticD, { cast: false }); // turn-signal stalk
    BAR(car, sp.clone().add(new THREE.Vector3(0.04, 0, 0)), sp.clone().add(new THREE.Vector3(0.17, 0.0, 0.03)), 0.012, 0.012, plasticD, { cast: false }); }
  B(car, 0.05, 0.05, 0.04, -0.33, 0.88, -0.34, chromeD, { cast: false });
  const keys = new THREE.Group(); keys.position.set(-0.33, 0.865, -0.315); car.add(keys); B(keys, 0.02, 0.05, 0.006, 0, -0.02, 0, flat(0xb8a060), { cast: false }); B(keys, 0.03, 0.035, 0.012, 0, -0.06, 0, flat(0x1a1a18), { cast: false }); C(keys, 0.012, 0.012, 0.004, 0.012, -0.045, 0, chromeD, { ax: 'z', seg: 8, cast: false });
  // pedals, floor, mats, tunnel and console with the shifter
  B(car, 0.12, 0.08, 0.02, -0.32, 0.47, -0.62, flat(0x1a1a18), { rx: 0.5 }); B(car, 0.06, 0.12, 0.02, -0.52, 0.47, -0.66, flat(0x1a1a18), { rx: 0.5 }); BAR(car, new THREE.Vector3(-0.32, 0.5, -0.6), new THREE.Vector3(-0.32, 0.7, -0.68), 0.015, 0.015, 'metal');
  B(car, 1.7, 0.012, 2.28, 0, 0.36, 0.2, carpetM, { cast: false });
  for (const [x, z, w, d] of [[-0.42, -0.25, 0.48, 0.55], [0.42, -0.25, 0.48, 0.55], [-0.42, 0.72, 0.5, 0.3], [0.42, 0.72, 0.5, 0.3]]) { B(car, w, 0.01, d, x, 0.371, z, flat(0x1a1817), { cast: false }); for (let i = 0; i < 6; i++) B(car, w - 0.06, 0.004, 0.01, x, 0.378, z - d / 2 + 0.05 + i * (d - 0.1) / 5, flat(0x252321), { cast: false }); }
  B(car, 0.3, 0.12, 1.6, 0, 0.42, -0.05, carpetM, { cast: false });
  B(car, 0.22, 0.2, 0.86, 0, 0.5, 0.14, plasticD); B(car, 0.2, 0.02, 0.3, 0, 0.605, 0.42, plastic); // console, armrest lid
  B(car, 0.1, 0.004, 0.2, 0, 0.6005, -0.1, flat(0x101010), { cast: false }); B(car, 0.02, 0.003, 0.14, 0.035, 0.602, -0.1, texMat(labelTex(['P', 'R', 'N', 'D', '2', '1'], { w: 16, h: 64, bg: '#101010', fg: '#d8d0b0', size: 9 })), { cast: false });
  const sh = BAR(car, new THREE.Vector3(0, 0.6, -0.08), new THREE.Vector3(0, 0.74, -0.1), 0.018, 0.018, chromeD); const kn = B(car, 0.05, 0.035, 0.07, 0, 0.75, -0.102, plasticD);
  C(car, 0.035, 0.035, 0.012, 0, 0.6, 0.12, flat(0x0a0a0a), { seg: 10, cast: false }); C(car, 0.035, 0.035, 0.012, 0, 0.6, 0.21, flat(0x0a0a0a), { seg: 10, cast: false }); // cup holders
  const cup = C(car, 0.034, 0.027, 0.11, 0, 0.655, 0.12, flat(0xe0d8c4), { seg: 10 }); C(car, 0.035, 0.035, 0.008, 0, 0.712, 0.12, flat(0x2a2a28), { seg: 10, cast: false }); B(car, 0.06, 0.03, 0.004, 0, 0.66, 0.085, flat(0x8a3020), { cast: false }); // coffee cup
  // seats: soft rounded velour shapes. The passenger cushion's top is flat at y 0.585 where the things lie (x 0.21..0.59)
  const lean = 0.16;
  for (const x of [-0.4, 0.4]) {
    B(car, 0.44, 0.14, 0.44, x, 0.42, 0.3, plasticD); for (const s of [-1, 1]) B(car, 0.03, 0.03, 0.6, x + s * 0.18, 0.37, 0.25, 'metal', { cast: false }); // base, rails
    RB(car, 0.44, 0.1, 0.5, x, 0.535, 0.3, cloth, 0.035); // cushion
    for (const s of [-1, 1]) RB(car, 0.06, 0.11, 0.46, x + s * 0.248, 0.56, 0.31, velour, 0.026); // side bolsters
    RB(car, 0.44, 0.64, 0.12, x, 0.92, 0.6, cloth, 0.045, { rx: lean }); // backrest
    for (const s of [-1, 1]) RB(car, 0.065, 0.6, 0.15, x + s * 0.235, 0.92, 0.612, velour, 0.03, { rx: lean });
    B(car, 0.5, 0.64, 0.02, x, 0.915, 0.68, plasticD, { rx: lean, cast: false }); // back shell
    for (const s of [-1, 1]) C(car, 0.007, 0.007, 0.1, x + s * 0.07, 1.27, 0.66, chromeD, { seg: 5, rx: lean, cast: false });
    RB(car, 0.27, 0.16, 0.09, x, 1.335, 0.672, cloth, 0.035, { rx: lean * 0.6 }); // headrest
    B(car, 0.06, 0.05, 0.04, x + (x < 0 ? 0.29 : -0.29), 0.6, 0.5, flat(0x1a1a18)); B(car, 0.03, 0.04, 0.012, x + (x < 0 ? 0.29 : -0.29), 0.63, 0.49, chromeD, { cast: false }); // buckle
  }
  RB(car, 1.52, 0.13, 0.46, 0, 0.5, 0.93, cloth, 0.04); RB(car, 1.52, 0.44, 0.11, 0, 0.8, 1.13, cloth, 0.04, { rx: 0.2 }); // rear bench
  for (const x of [-0.37, 0.37]) B(car, 0.005, 0.37, 0.004, x, 0.81, 1.075, flat(0x2a2620), { rx: 0.2, cast: false }); // seams between the places
  B(car, 1.62, 0.025, 0.15, 0, 0.99, 1.295, flat(0x2a2826), { cast: false }); for (const x of [-0.55, 0.55]) B(car, 0.2, 0.004, 0.1, x, 1.004, 1.3, texMat(grid('#141414', '#3a3a38')), { cast: false }); // parcel shelf
  // door cards (all four doors), sills, handles, cranks, lock pins, speakers, belts
  for (const s of [-1, 1]) for (const [z0, z1, isFront] of [[DZ0 + 0.01, DZ1 - 0.01, true], [DZ1 + 0.02, 0.99, false]]) {
    const len = z1 - z0, zc = (z0 + z1) / 2, x = s * (XB - 0.052);
    PB(0.035, 0.56, len, x, 0.69, zc, clothPlain); PB(0.05, 0.075, len, s * (XB - 0.058), 0.94, zc, plastic); PB(0.06, 0.016, len, s * (XB - 0.04), 0.985, zc, trimBlack, { cast: false });
    PB(0.09, 0.055, len * 0.55, s * (XB - 0.1), 0.775, zc + len * 0.12, plastic); PB(0.04, 0.05, 0.12, s * (XB - 0.125), 0.82, zc + len * 0.12, plasticD); // armrest, pull cup
    PB(0.02, 0.025, 0.09, s * (XB - 0.075), 0.9, z0 + (isFront ? 0.71 : 0.36), chromeD, { cast: false }); // inner handle
    PB(0.04, 0.15, 0.2, s * (XB - 0.071), 0.54, z0 + 0.16, texMat(grid('#151515', '#3a3a36')), { cast: false }); // speaker
    PB(0.025, 0.06, len * 0.6, s * (XB - 0.075), 0.47, zc, plasticD, { cast: false }); // map pocket
    { const cz = z0 + len * 0.45; PB(0.02, 0.02, 0.02, s * (XB - 0.08), 0.84, cz, chromeD, { cast: false }); PB(0.012, 0.09, 0.012, s * (XB - 0.09), 0.81, cz + 0.02, chromeD, { rx: 0.5, cast: false }); PB(0.025, 0.025, 0.04, s * (XB - 0.1), 0.775, cz + 0.05, plasticD, { cast: false }); } // window crank
    PB(0.012, 0.03, 0.012, s * (XB - 0.04), 1.005, z1 - 0.06, flat(0x1a1a18), { cast: false }); // lock pin
    if (isFront) { PB(0.06, 0.06, 0.06, s * (XB - 0.07), 0.92, z0 + 0.06, plasticD, { cast: false }); }
  }
  for (const s of [-1, 1]) { BAR(car, new THREE.Vector3(s * 0.79, 1.36, 0.43), new THREE.Vector3(s * 0.77, 0.62, 0.5), 0.045, 0.008, flat(0x1a1a18), { cast: false }); B(car, 0.05, 0.03, 0.03, s * 0.79, 1.36, 0.43, chromeD, { cast: false }); }
  // headliner, visors, dome light, grab handles, rear-view mirror, air freshener
  B(car, 1.68, 0.025, 1.64, 0, 1.462, 0.18, headM, { cast: false });
  for (const x of [-0.4, 0.4]) { B(car, 0.42, 0.022, 0.19, x, 1.44, -0.53, headM, { rx: 0.08 }); B(car, 0.02, 0.012, 0.012, x - 0.2, 1.448, -0.6, chromeD, { cast: false }); }
  B(car, 0.12, 0.003, 0.06, 0.4, 1.428, -0.53, flat(0x7a8a90), { rx: 0.08, cast: false }); // vanity mirror
  B(car, 0.16, 0.025, 0.1, 0, 1.445, 0.25, flat(0xd8d0b8), { cast: false }); B(car, 0.13, 0.004, 0.07, 0, 1.431, 0.25, glow(0xffe8b0, 1), { cast: false, keep: true });
  for (const s of [-1, 1]) B(car, 0.025, 0.025, 0.16, s * 0.78, 1.42, 0.2, plasticD, { cast: false });
  B(car, 0.025, 0.08, 0.025, 0, 1.43, -0.6, plasticD, { rx: 0.5 }); // mirror stem
  const mg = new THREE.Group(); mg.position.set(0, 1.38, -0.56); car.add(mg); // the mirror tilts as one piece (ending B)
  B(mg, 0.26, 0.075, 0.035, 0, 0, 0, plasticD); B(mg, 0.02, 0.01, 0.012, 0, -0.042, 0.004, flat(0x2a2a26), { cast: false }); // housing, day/night tab
  const rv = new THREE.Mesh(new THREE.PlaneGeometry(0.24, 0.06), flat(0x3e4a4e)); rv.position.set(0, 0, 0.0185); mg.add(rv);
  const fresh = new THREE.Group(); fresh.position.set(0.11, 1.345, -0.545); car.add(fresh); B(fresh, 0.004, 0.1, 0.004, 0, -0.05, 0, 'black', { cast: false }); B(fresh, 0.065, 0.09, 0.006, 0, -0.14, 0, flat(0x3a7a3a), { cast: false }); B(fresh, 0.04, 0.05, 0.007, 0, -0.08, 0, flat(0x3a7a3a), { cast: false });
  // a road map in the passenger footwell, a cassette case on the console
  B(car, 0.26, 0.012, 0.2, 0.42, 0.385, -0.42, labelMat(labelTex(['ILLINOIS', 'ROAD MAP'], { w: 64, h: 48, bg: '#c8b880', fg: '#2a4a2a', size: 9 })), { ry: 0.35, cast: false });
  B(car, 0.11, 0.017, 0.07, 0.0, 0.625, 0.33, texMat(labelTex(['C-90'], { w: 32, h: 16, bg: '#d8d4c8', fg: '#202020', size: 8 })), { ry: 0.2, cast: false });

  // ================= the door as a part =================
  const door = { group: dg, k: 0, open(v) { this.k = v; dg.rotation.y = -1.05 * Math.sin(v * PI / 2); } };

  // dim warm courtesy light (dome lamp left on): lets the player make out what lies on the passenger seat at night
  const dome = new THREE.PointLight(0xffd6a0, 0, 2.4, 1.7); dome.position.set(0.15, 1.36, 0.25); car.add(dome);
  const api = { dome, spots, setDome: (v) => { dome.intensity = v; }, wheelPoint: (side) => wheel.localToWorld(new THREE.Vector3(side === 'R' ? 0.148 : -0.148, 0.075, 0.015)), group: car, wipersOn: true, lightsOn: false, rainOn: true, wipeT: 0, t: 0, items: {}, clockM, seatEye: new THREE.Vector3(-0.4, 1.16, 0.22) };
  api.setLights = (on) => { api.lightsOn = on; hl.forEach((m) => (m.material = on ? hlOn : hlOff)); tl.forEach((m) => (m.material = on ? tlOn : tlOff)); spots.forEach((sp) => (sp.intensity = on ? 90 : 0)); };
  const angle = (w, ph) => w.a0 + (w.a1 - w.a0) * ph;
  api.wiperAngles = () => wipers.map((w) => w.p.rotation.z);
  api.update = (dt) => {
    api.t += dt; fresh.rotation.z = Math.sin(api.t * 1.3) * 0.08 + Math.sin(api.t * 0.6) * 0.04; fresh.rotation.x = Math.sin(api.t * 0.9 + 1) * 0.05;
    // the sweep: up 0..0.43, down 0.43..0.86, a short rest; eased like a crank-driven linkage
    let ph = 0; if (api.wipersOn || api.wipeT > 0) { api.wipeT = (api.wipeT + dt / 2.3) % 1; if (!api.wipersOn && api.wipeT > 0.86) api.wipeT = 0; const t = api.wipeT; ph = t < 0.43 ? (1 - Math.cos(PI * t / 0.43)) / 2 : t < 0.86 ? (1 + Math.cos(PI * (t - 0.43) / 0.43)) / 2 : 0; }
    for (const w of wipers) w.p.rotation.z = angle(w, ph);
    const running = api.wipersOn || api.wipeT > 0, blades = running ? wipers.map((w) => ({ px: w.px, py: w.py, r0: w.r0, r1: w.r1, a: w.p.rotation.z })) : null;
    for (const g of panes) g.update(dt, { rain: api.rainOn, blades: g === wsRain ? blades : null });
  };
  api.dropsOff = () => { api.rainOn = false; }; // rain stops: the beads left on the glass slowly dry
  api.setClock = (s) => { clockM.map = clockTexture(s); clockM.needsUpdate = true; };
  api.rearMirror = rv; api.rearMirrorGroup = mg; api.rain = rain; api.door = door; api.wsRain = wsRain; api.wipers = wipers;
  // few draw calls: merge what does not move
  mergeStatic(car); mergeStatic(dg);
  area.group.add(car);
  { const l = area.lamp((o.x ?? 0) - 0.15, 1.15, (o.z ?? 0) - 0.15, { color: 0xffb070, intensity: 3.2, range: 3.4, flicker: 'slow' }); api.dashLamp = l; } // dash glow so the interior reads
  api.col = area.addCol((o.x ?? 0) - 0.95, 0, (o.z ?? 0) - 2.5, (o.x ?? 0) + 0.95, 1.6, (o.z ?? 0) + 2.5, { occ: 1, tag: 'car' });
  area.onUpdate((dt) => api.update(dt));
  return api;
}
