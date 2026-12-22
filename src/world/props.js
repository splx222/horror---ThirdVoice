// Procedural props (low-poly, PSX proportions). Each function returns a THREE.Group with y=0 at floor level.
import * as THREE from 'three';
import { nextRng, Kit, fillRect, POOLS } from './clutter.js';
import { mat, flat, glow, boxGeo, labelTex, labelMat, tex } from '../engine/textures.js';

// every box shrinks by a random 0.2–1 mm per side: two prop boxes whose faces would lie exactly in one plane (stacked papers,
// shelf boards on uprights, panels on a frame) then sit a fraction of a millimetre apart instead of flickering through each other
const JIT = (mesh, w, h, d) => { const k = () => 0.0002 + Math.random() * 0.0008; mesh.scale.set(Math.max(0.85, 1 - 2 * k() / w), Math.max(0.85, 1 - 2 * k() / h), Math.max(0.85, 1 - 2 * k() / d)); return mesh; };
const B = (g, w, h, d, x, y, z, m, o = {}) => {
  const mesh = new THREE.Mesh(boxGeo(w, h, d, o.texel ?? 1.2), typeof m === 'string' ? mat(m) : Array.isArray(m) ? mat(m[0], { color: m[1] }) : m);
  mesh.position.set(x, y, z); if (o.rx) mesh.rotation.x = o.rx; if (o.ry) mesh.rotation.y = o.ry; if (o.rz) mesh.rotation.z = o.rz;
  mesh.castShadow = o.cast !== false; mesh.receiveShadow = true; JIT(mesh, w, h, d); mesh.userData.jit = 1; g.add(mesh); return mesh;
};
const CYL = (g, r1, r2, h, x, y, z, m, seg = 8, o = {}) => {
  const mesh = new THREE.Mesh(new THREE.CylinderGeometry(r1, r2, h, seg), typeof m === 'string' ? mat(m) : Array.isArray(m) ? mat(m[0], { color: m[1] }) : m);
  mesh.position.set(x, y, z); if (o.rx) mesh.rotation.x = o.rx; if (o.rz) mesh.rotation.z = o.rz; mesh.castShadow = o.cast !== false; mesh.receiveShadow = true; g.add(mesh); return mesh;
};

export { B, CYL }; // shared with furnish.js
// ---------------- generic furniture ----------------
export function desk(w = 1.5, d = 0.75, o = {}) {
  // a desk with a hollow drawer pedestal on the right: g.userData.drawers are real drawers (open-top trays) that slide +z
  const g = new THREE.Group(); const m = o.mat ?? ['wood', 0xaa9a88], dark = ['woodDark', 0x4a3a2c];
  B(g, w, 0.05, d, 0, 0.74, 0, m); B(g, 0.05, 0.715, d - 0.05, -w / 2 + 0.05, 0.3575, 0, m); g.userData.top = 0.765;
  B(g, w - 0.1, 0.5, 0.03, 0, 0.45, -d / 2 + 0.05, m);
  g.userData.drawers = [];
  if (o.drawers !== false) {
    const pw = 0.42, px = w / 2 - pw / 2 - 0.02, pd = d - 0.06, ph = 0.7; // pedestal carcass: sides, back, bottom, rails
    for (const sx of [-1, 1]) B(g, 0.02, ph + 0.015, pd, px + sx * (pw / 2 - 0.01), (ph + 0.015) / 2, 0, m);
    B(g, pw - 0.04, ph - 0.005, 0.02, px, (ph - 0.005) / 2 + 0.02, -pd / 2 + 0.01, dark); B(g, pw - 0.04, 0.02, pd - 0.02, px, 0.05, 0.01, dark);
    for (let i = 0; i < 4; i++) B(g, pw - 0.04, 0.02, 0.03, px, 0.08 + i * 0.21, pd / 2 - 0.015, m);
    for (let i = 0; i < 3; i++) { const dr = drawerBox(pw - 0.05, 0.19, pd - 0.06, m, dark); dr.position.set(px, 0.195 + (2 - i) * 0.21, pd / 2); g.add(dr); g.userData.drawers.push(dr); }
  } else B(g, 0.05, 0.715, d - 0.05, w / 2 - 0.05, 0.3575, 0, m);
  return g;
}
// one drawer: front panel + handle + open-top tray (bottom, sides, back). Origin = middle of the front's back face; it
// slides toward +z. userData.floor = local height of the tray's inside bottom, userData.inner = [w, depth] free space.
export function drawerBox(w, h, depth, m, dark = ['metalDark', 0x3a3e3a], o = {}) {
  const dr = new THREE.Group(); const t = 0.012, fh = h, tray = h - 0.04;
  B(dr, w, fh, 0.022, 0, 0, 0.011, m); B(dr, Math.min(0.16, w * 0.4), 0.022, 0.03, 0, fh * 0.18, 0.035, 'metal', { cast: false });
  if (o.label !== false) B(dr, 0.07, 0.035, 0.004, 0, -fh * 0.15, 0.0235, flat(0xd8d0b0), { cast: false });
  const yb = -fh / 2 + 0.02; B(dr, w - 0.02, t, depth, 0, yb + t / 2, -depth / 2, dark);
  for (const sx of [-1, 1]) B(dr, t, tray - t, depth, sx * (w / 2 - 0.01 - t / 2), yb + t + (tray - t) / 2, -depth / 2, dark);
  B(dr, w - 0.02 - 2 * t, tray - t, t, 0, yb + t + (tray - t) / 2, -depth + t / 2, dark);
  dr.userData.front = [w, fh]; dr.userData.floor = yb + t; dr.userData.inner = [w - 0.04 - 2 * t, depth - 2 * t]; dr.userData.depth = depth; dr.userData.isDrawer = true;
  return dr;
}
// lay an object flat inside a drawer (or on any surface): its lowest point ends 1 mm above `floorY` in the parent's space
export function restOn(parent, obj, x, floorY, z, ry = 0) {
  obj.position.set(x, 0, z); obj.rotation.y = ry; parent.add(obj); obj.updateMatrixWorld(true);
  const inv = new THREE.Matrix4().copy(parent.matrixWorld).invert(); let minY = Infinity; const v = new THREE.Vector3();
  obj.traverse((m) => { if (!m.isMesh || !m.visible || !m.geometry) return; const pos = m.geometry.attributes.position; for (let i = 0; i < pos.count; i++) { v.fromBufferAttribute(pos, i).applyMatrix4(m.matrixWorld).applyMatrix4(inv); if (v.y < minY) minY = v.y; } });
  if (minY !== Infinity) obj.position.y = floorY - minY + 0.001; return obj;
}
export function chair(o = {}) {
  const g = new THREE.Group(); const m = o.mat ?? ['woodDark', 0xaaaaaa];
  B(g, 0.44, 0.05, 0.44, 0, 0.46, 0, m); B(g, 0.44, 0.5, 0.05, 0, 0.74, -0.2, m);
  for (const [x, z] of [[-0.19, -0.19], [0.19, -0.19], [-0.19, 0.19], [0.19, 0.19]]) B(g, 0.04, 0.46, 0.04, x, 0.23, z, m);
  if (o.fallen) { g.rotation.z = Math.PI / 2; g.position.y = 0.23; g.rotation.y = o.fallen === true ? 0.4 : o.fallen; }
  return g;
}
function officeChair__raw(o = {}) {
  const g = new THREE.Group(); B(g, 0.5, 0.08, 0.5, 0, 0.5, 0, ['fabric', 0x6a4a40]); B(g, 0.46, 0.5, 0.07, 0, 0.82, -0.22, ['fabric', 0x6a4a40]); CYL(g, 0.03, 0.03, 0.4, 0, 0.27, 0, 'metalDark', 6);
  CYL(g, 0.075, 0.075, 0.056, 0, 0.058, 0, 'metalDark', 8); for (let i = 0; i < 5; i++) { const a = (i / 5) * 6.283; B(g, 0.25, 0.04, 0.05, Math.cos(a) * 0.175, 0.06, Math.sin(a) * 0.175, 'metalDark', { ry: -a }); CYL(g, 0.022, 0.022, 0.03, Math.cos(a) * 0.28, 0.022, Math.sin(a) * 0.28, 'black', 6, { rx: Math.PI / 2, ry: -a }); } // casters on the floor
  if (o.fallen) { g.rotation.x = Math.PI / 2; g.position.y = 0.25; g.rotation.y = o.fallen === true ? 1.2 : o.fallen; }
  return g;
}
export function table(w = 1.8, d = 0.8, h = 0.8, m = ['metal', 0xbbbbb0]) {
  const g = new THREE.Group(); B(g, w, 0.05, d, 0, h, 0, m);
  for (const [x, z] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) B(g, 0.05, h - 0.025, 0.05, x * (w / 2 - 0.06), (h - 0.025) / 2, z * (d / 2 - 0.06), 'metalDark');
  g.userData.top = h + 0.025; return g; // top surface height (items rest on it)
}
function cabinet__raw(o = {}) { // filing cabinet: hollow steel carcass with real drawers (trays with hanging files); returns {group, drawers[]}
  const g = new THREE.Group(); const n = o.n ?? 3, w = 0.5, d = 0.6, h = 0.35 * n + 0.1; const m = ['metalDark', o.color ?? 0x8f9a8a], dark = ['metalDark', 0x3c403c];
  for (const sx of [-1, 1]) B(g, 0.02, h - 0.02, d, sx * (w / 2 - 0.01), (h - 0.02) / 2, 0, m);
  B(g, w, 0.02, d, 0, h - 0.01, 0, m); B(g, w - 0.04, 0.07, d - 0.02, 0, 0.035, 0.0, m); B(g, w - 0.04, h - 0.09, 0.02, 0, 0.07 + (h - 0.09) / 2, -d / 2 + 0.01, dark);
  for (let i = 0; i <= n; i++) B(g, w - 0.04, 0.05, 0.02, 0, i === n ? h - 0.045 : 0.07 + 0.35 * i, d / 2 - 0.01, m);
  const drawers = [], tones = [0xb8a878, 0x9a8a60, 0xc8b888, 0x8a9a7a, 0xa89868];
  for (let i = 0; i < n; i++) {
    const dr = drawerBox(w - 0.04, 0.3, d - 0.06, ['metalDark', 0xa5b0a0], dark); dr.position.set(0, 0.07 + 0.35 * i + 0.175, d / 2);
    if (o.files !== false) { // most drawers hang files (how many, which colours, a folder pulled up, papers sticking out); some only hold loose things
      const r = nextRng(), depth = d - 0.06, fy = dr.userData.floor;
      if (r() < 0.72) { const k = 2 + Math.floor(r() * 7), sp = 0.024 + r() * 0.014; let z = -depth + 0.045;
        for (let f = 0; f < k && z < -0.16; f++) { const up = r() < 0.14 ? 0.02 + r() * 0.04 : 0, hgt = 0.18 + r() * 0.03, top = fy + 0.1 + up + hgt / 2;
          B(dr, w - 0.12, hgt, 0.012, (r() - 0.5) * 0.01, fy + 0.1 + up, z, ['paper', tones[Math.floor(r() * 5)]], { cast: false, rx: (r() - 0.5) * 0.1 });
          if (r() < 0.6) B(dr, 0.06, 0.016, 0.013, -0.12 + r() * 0.24, top + 0.007, z, flat([0xc04040, 0x4060a0, 0x40a060, 0xd0b030, 0xe8e0c8][Math.floor(r() * 5)]), { cast: false });
          if (r() < 0.22) B(dr, w - 0.17, 0.025, 0.003, (r() - 0.5) * 0.03, top + 0.004, z + 0.008, flat(0xe8e4d8), { cast: false, rz: (r() - 0.5) * 0.06 });
          z += sp + (r() < 0.15 ? 0.03 : 0); }
        dr.userData.freeZ = [z + 0.01, -0.012]; }
      else dr.userData.freeZ = [-depth + 0.014, -0.012]; }
    g.add(dr); drawers.push(dr);
  }
  return { group: g, drawers, w, d, h };
}
function locker__raw(o = {}) { // locker with hinged door: returns {group, door(pivot)}
  const g = new THREE.Group(); const w = 0.45, h = 1.9, d = 0.5, m = ['metalDark', o.color ?? 0x6f8a78];
  B(g, w - 0.032, h - 0.06, 0.03, 0, h / 2, -d / 2, m); B(g, 0.03, h, d, -w / 2, h / 2, 0, m); B(g, 0.03, h, d, w / 2, h / 2, 0, m); B(g, w - 0.032, 0.03, d - 0.03, 0, h - 0.015, 0, m); B(g, w - 0.032, 0.03, d - 0.03, 0, 0.02, 0, m); B(g, w - 0.04, 0.02, d - 0.04, 0, 1.2, 0, ['metalDark', 0x333]); // panels fit between the sides: no shared faces
  const door = new THREE.Group(); door.position.set(-w / 2, 0, d / 2);
  B(door, w, h, 0.03, w / 2, h / 2, 0, m); for (let i = 0; i < 4; i++) B(door, 0.28, 0.02, 0.035, w / 2, h - 0.25 - i * 0.05, 0.005, 'black'); B(door, 0.04, 0.12, 0.04, w - 0.06, 1.0, 0.03, 'metal');
  g.add(door); return { group: g, door, w, h, d };
}
// a run of video cassettes standing on a shelf: one box with a strip of spines and labels on its front (cheap to draw)
let _vhsMat = null; const _vhsGeo = {};
function vhsMat() {
  if (_vhsMat) return _vhsMat;
  const c = document.createElement('canvas'); c.width = 128; c.height = 32; const g = c.getContext('2d'); let s = 11; const r = () => ((s = (s * 16807) % 2147483647) / 2147483647);
  for (let x = 0; x < 128;) { const w = 5 + Math.floor(r() * 2); g.fillStyle = r() < 0.15 ? '#2c2c34' : '#151517'; g.fillRect(x, 0, w, 32); g.fillStyle = ['#d8d0b8', '#c8c0a0', '#e4dccc', '#b8c0c8', '#d8c090'][Math.floor(r() * 5)]; const y0 = 7 + Math.floor(r() * 3); g.fillRect(x + 1, y0, w - 2, 15); g.fillStyle = '#4a4a48'; for (let k = 0; k < 3; k++) g.fillRect(x + 2, y0 + 3 + k * 4, w - 4, 1); g.fillStyle = '#000'; g.fillRect(x + w - 1, 0, 1, 32); x += w; }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.magFilter = THREE.NearestFilter; t.minFilter = THREE.NearestFilter; t.generateMipmaps = false; t.wrapS = THREE.RepeatWrapping;
  _vhsMat = labelMat(t); return _vhsMat;
}
function vhsGeo(w, h, d) {
  const k = w.toFixed(2) + '|' + h.toFixed(3); if (_vhsGeo[k]) return _vhsGeo[k];
  const geo = new THREE.BoxGeometry(w, h, d), uv = geo.attributes.uv; // faces: +x, -x, +y, -y, +z, -z; the front (+z) shows the spines at 2.5 cm each
  for (let f = 0; f < 6; f++) for (let v = 0; v < 4; v++) { const i = f * 4 + v; if (f === 4 || f === 5) uv.setX(i, uv.getX(i) * w / 0.6); else if (f === 2 || f === 3) { uv.setXY(i, uv.getX(i) * w / 0.6, 0.02); } else uv.setXY(i, 0.02, uv.getY(i)); }
  return (_vhsGeo[k] = geo);
}
function shelf__raw(w = 1.8, h = 2.2, d = 0.45, rows = 5, o = {}) {
  // steel shelving: two uprights, a back, boards; contents by o.kind: 'binders' (default), 'boxes' (archive cartons),
  // 'parts' (electrical spares: small bins, coils, fuse boxes), 'linen' (folded sheets), 'jars' (bottles), 'empty'
  const g = new THREE.Group(); const m = o.mat ?? ['metalDark', 0x777c70]; let sd = (o.seed ?? 7) * 7919 + 17; const r = () => ((sd = (sd * 16807) % 2147483647) / 2147483647);
  for (const x of [-w / 2 + 0.02, w / 2 - 0.02]) B(g, 0.04, h, d, x, h / 2, 0, m);
  B(g, w - 0.08, h - 0.1, 0.015, 0, 0.05 + (h - 0.1) / 2, -d / 2 + 0.0075, m);
  const by = (i) => 0.08 + (i * (h - 0.1)) / rows; for (let i = 0; i <= rows; i++) B(g, w - 0.08, 0.025, d - 0.02, 0, by(i), 0.005, m);
  const fill = o.fill ?? 0.8, kind = o.kind ?? 'binders', x0 = -w / 2 + 0.06, x1 = w / 2 - 0.06, gap = (h - 0.1) / rows - 0.04;
  const kit = kind === 'parts' || kind === 'jars' ? new Kit() : null, kr = kit ? nextRng() : null;
  const KP = { parts: [...POOLS.tech, ['partsbox', 2], ['bulbs', 1], ['can', 0.4]], jars: [['bottle', 3], ['specimen', 1.5], ['sugar', 0.6], ['pillbottle', 1], ['vials', 1.2], ['ampoules', 0.8], ['gauze', 0.6]] };
  for (let i = 0; i < rows; i++) {
    const y = by(i) + 0.0125; let x = x0 + r() * 0.05;
    if (kit) { if (kr() < fill + 0.15) fillRect(kit, kr, KP[kind], x0, x1, -d / 2 + 0.03, d / 2 - 0.03, y, gap - 0.01, { max: 4 + Math.floor(kr() * 6), flip: false, rotP: 0.2 }); continue; }
    while (x < x1 - 0.06) {
      if (r() > fill + 0.12) { x += 0.12 + r() * 0.2; continue; }
      if (kind === 'binders') { const bw = 0.045 + r() * 0.035, bh = Math.min(gap, 0.26 + r() * 0.06), tone = [0x2a3a5a, 0x5a2a24, 0x2a4a34, 0x6a6458, 0x3a3a38, 0x7a5a2a][Math.floor(r() * 6)];
        if (x + bw > x1) break; B(g, bw, bh, d - 0.12, x + bw / 2, y + bh / 2, 0.01, ['plastic', tone], { cast: false }); B(g, bw * 0.6, 0.05, 0.003, x + bw / 2, y + bh * 0.7, d / 2 - 0.05 + 0.0015, flat(0xd8d0b8), { cast: false }); x += bw + 0.004; }
      else if (kind === 'boxes') { const bw = 0.3 + r() * 0.08, bh = Math.min(gap, 0.24 + r() * 0.04); if (x + bw > x1) break;
        B(g, bw, bh, d - 0.08, x + bw / 2, y + bh / 2, 0.01, ['paper', [0x8a7050, 0x7a6448, 0x96805c][Math.floor(r() * 3)]], { cast: false, texel: 0.6 }); B(g, 0.1, 0.05, 0.003, x + bw / 2, y + bh * 0.6, (d - 0.08) / 2 + 0.01 + 0.0015, flat(0xd8d0b8), { cast: false }); x += bw + 0.02; }
      else if (kind === 'parts') { const t = r(); if (t < 0.5) { const bw = 0.16, bh = Math.min(gap, 0.12); if (x + bw > x1) break; B(g, bw, bh, 0.28, x + bw / 2, y + bh / 2, 0.02, ['plastic', [0x2a4a7a, 0x8a2a20, 0x8a7a20][Math.floor(r() * 3)]], { cast: false }); x += bw + 0.03; }
        else if (t < 0.75) { const k = 0.07; if (x + 2 * k > x1) break; const c = new THREE.Mesh(new THREE.TorusGeometry(k, 0.025, 4, 10), flat([0x1a1a1a, 0x8a2a1a, 0x1a3a7a][Math.floor(r() * 3)])); c.rotation.x = Math.PI / 2; c.position.set(x + k + 0.02, y + 0.025, 0.02); c.castShadow = false; g.add(c); x += 2 * k + 0.06; }
        else { const bw = 0.22, bh = Math.min(gap, 0.14); if (x + bw > x1) break; B(g, bw, bh, 0.18, x + bw / 2, y + bh / 2, 0.04, ['metalDark', 0x6a6e66], { cast: false }); B(g, 0.08, 0.03, 0.003, x + bw / 2, y + bh * 0.6, 0.04 + 0.09 + 0.0015, flat(0xc8a020), { cast: false }); x += bw + 0.03; } }
      else if (kind === 'linen') { const bw = 0.34, bh = Math.min(gap, 0.08 + Math.floor(r() * 3) * 0.05); if (x + bw > x1) break; B(g, bw, bh, d - 0.1, x + bw / 2, y + bh / 2, 0.01, ['fabric', [0xd8d8cc, 0xc8ccc0, 0xb8c4c0][Math.floor(r() * 3)]], { cast: false }); x += bw + 0.03; }
      else if (kind === 'vhs') { const bw = 0.28 + r() * 0.5, bh = Math.min(gap, 0.19); if (x + bw > x1) { x = x1; continue; } const mm = new THREE.Mesh(vhsGeo(bw, bh, 0.11), vhsMat()); mm.position.set(x + bw / 2, y + bh / 2, d / 2 - 0.06 - 0.055); mm.castShadow = false; mm.receiveShadow = true; g.add(mm); x += bw + 0.01 + (r() < 0.3 ? 0.08 + r() * 0.2 : 0); }
      else if (kind === 'jars') { const k = 0.035 + r() * 0.015, hh = Math.min(gap, 0.1 + r() * 0.08); if (x + 2 * k > x1) break; CYL(g, k, k, hh, x + k, y + hh / 2, (r() - 0.5) * 0.1, flat([0x8a5a2a, 0xe0e0d8, 0x5a6a4a, 0x3a4a6a][Math.floor(r() * 4)]), 7, { cast: false }); x += 2 * k + 0.02; }
      else break;
    }
  }
  if (kit && kit.n) g.add(kit.build());
  return g;
}
function boxStack__raw(n = 3, o = {}) {
  // cartons stacked one on another: every carton rests exactly on the one below and never pokes into it
  const g = new THREE.Group(); let sd = (o.seed ?? n * 131 + Math.floor(Math.random() * 1000)) * 7919 + 17; const r = () => ((sd = (sd * 16807) % 2147483647) / 2147483647);
  let y = 0, pw = 0.62, pd = 0.5, px = 0, pz = 0;
  for (let i = 0; i < n; i++) {
    const w = Math.min(pw, 0.44 + r() * 0.16), d = Math.min(pd, w * (0.75 + r() * 0.1)), h = w * (0.6 + r() * 0.15), ry = (r() - 0.5) * 0.3;
    // keep the carton's footprint over the one below (the rotated corners stay inside)
    const slack = Math.max(0, (Math.min(pw, pd) - Math.hypot(w, d) * 0.85) / 2), x = px + (r() - 0.5) * slack, z = pz + (r() - 0.5) * slack;
    B(g, w, h, d, x, y + h / 2, z, ['paper', [0xa89870, 0x96805c, 0x8a7050][Math.floor(r() * 3)]], { ry, texel: 0.6 });
    B(g, 0.12, 0.06, 0.003, x + Math.sin(ry) * (d / 2 + 0.0015), y + h * 0.62, z + Math.cos(ry) * (d / 2 + 0.0015), flat(0xd8d0b8), { ry, cast: false });
    y += h + 0.002; pw = w; pd = d; px = x; pz = z;
  }
  return g;
}
function bed__raw(kind = 'hospital') {
  const g = new THREE.Group();
  if (kind === 'hospital') { B(g, 0.95, 0.06, 2.0, 0, 0.55, 0, 'metal'); B(g, 0.9, 0.14, 1.9, 0, 0.65, 0, 'bed'); B(g, 0.9, 0.06, 0.4, 0, 0.78, -0.7, ['bed', 0xd8d8cc]); for (const [x, z] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) CYL(g, 0.03, 0.03, 0.5, x * 0.42, 0.27, z * 0.9, 'metalDark', 6); B(g, 0.95, 0.5, 0.04, 0, 0.85, -1.0, 'metal', { cast: false }); }
  else { B(g, 0.95, 0.35, 1.9, 0, 0.3, 0, 'woodDark'); B(g, 0.88, 0.16, 1.8, 0, 0.5, 0.02, 'childBed'); B(g, 0.5, 0.1, 0.3, 0, 0.62, -0.7, ['bed', 0xe6e0d0]); B(g, 0.95, 0.7, 0.06, 0, 0.55, -0.97, 'woodDark'); B(g, 0.95, 0.5, 0.06, 0, 0.45, 0.97, 'woodDark'); }
  return g;
}
function wheelchair__raw() {
  const g = new THREE.Group();
  B(g, 0.46, 0.05, 0.44, 0, 0.5, 0, ['fabric', 0x3a3a38]); B(g, 0.46, 0.48, 0.05, 0, 0.78, -0.22, ['fabric', 0x3a3a38]);
  for (const s of [-1, 1]) { CYL(g, 0.3, 0.3, 0.04, s * 0.27, 0.3, -0.05, ['metalDark', 0x4a4a48], 10, { rz: Math.PI / 2 }); CYL(g, 0.08, 0.08, 0.03, s * 0.22, 0.08, 0.35, 'black', 6, { rz: Math.PI / 2 }); B(g, 0.04, 0.04, 0.4, s * 0.22, 0.65, -0.05, 'metalDark'); B(g, 0.04, 0.4, 0.04, s * 0.22, 0.3, 0.25, 'metalDark'); }
  return g;
}
function radiator__raw(w = 1.0) { const g = new THREE.Group(); for (let i = 0; i < Math.floor(w / 0.1); i++) B(g, 0.08, 0.55, 0.09, -w / 2 + 0.06 + i * 0.1, 0.45, 0, ['metalDark', 0xb8b8a8]); B(g, w, 0.04, 0.1, 0, 0.74, 0, 'metalDark'); return g; }
export function pipe(len, axis = 'x', r = 0.06, m = ['rust', 0x999080]) {
  const g = new THREE.Group(); const c = new THREE.Mesh(new THREE.CylinderGeometry(r, r, len, 7), mat(m[0], { color: m[1] })); c.castShadow = false;
  if (axis === 'x') c.rotation.z = Math.PI / 2; else if (axis === 'z') c.rotation.x = Math.PI / 2; g.add(c); return g;
}
function speakerBox__raw() { const g = new THREE.Group(); B(g, 0.32, 0.4, 0.18, 0, 0, 0, ['plastic', 0x6a6a60]); B(g, 0.24, 0.3, 0.02, 0, 0, 0.095, 'black'); for (let i = 0; i < 4; i++) B(g, 0.22, 0.012, 0.025, 0, -0.1 + i * 0.07, 0.1, ['metal', 0x888880]); return g; }
// Analog wall clock, face toward +z, 5 cm deep (centre 2.5 cm off the wall). Running clocks show the night's time:
// 23:47 when the game starts in the car, plus the time played (tickClocks, called every frame). A clock made with
// { stopped: true } stays at 23:47 and its second hand only twitches. The old string argument is kept for call sites.
const CLOCKS = [];
let dialTex = null;
function clockDial() {
  if (dialTex) return dialTex;
  const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d');
  g.fillStyle = '#d8d2bc'; g.beginPath(); g.arc(64, 64, 63, 0, Math.PI * 2); g.fill();
  g.strokeStyle = '#1a1a16'; g.lineCap = 'butt';
  for (let i = 0; i < 60; i++) { const a = i / 60 * Math.PI * 2, r0 = i % 5 ? 55 : 49, r1 = 60; g.lineWidth = i % 5 ? 1.5 : 4; g.beginPath(); g.moveTo(64 + Math.sin(a) * r0, 64 - Math.cos(a) * r0); g.lineTo(64 + Math.sin(a) * r1, 64 - Math.cos(a) * r1); g.stroke(); }
  g.fillStyle = '#1a1a16'; g.font = 'bold 17px Arial'; g.textAlign = 'center'; g.textBaseline = 'middle';
  for (const [n, a] of [['12', 0], ['3', 3], ['6', 6], ['9', 9]]) { const t = a / 12 * Math.PI * 2; g.fillText(n, 64 + Math.sin(t) * 38, 65 - Math.cos(t) * 38); }
  g.font = '8px Arial'; g.fillText('STATION 09', 64, 88);
  dialTex = new THREE.CanvasTexture(c); dialTex.colorSpace = THREE.SRGBColorSpace; dialTex.magFilter = THREE.NearestFilter; dialTex.minFilter = THREE.LinearFilter; return dialTex;
}
export function wallClock(_label = '23:47', o = {}) {
  const g = new THREE.Group(), R = 0.22;
  const rim = CYL(g, R, R, 0.05, 0, 0, 0, ['plastic', 0x2a2a26], 18, { rx: Math.PI / 2 });
  const face = new THREE.Mesh(new THREE.CircleGeometry(R * 0.9, 24), new THREE.MeshLambertMaterial({ map: clockDial() })); face.position.z = 0.026; g.add(face);
  const glass = new THREE.Mesh(new THREE.CircleGeometry(R * 0.9, 24), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.06, depthWrite: false })); glass.position.z = 0.04; g.add(glass);
  const hand = (len, w, z, color) => { const p = new THREE.Group(); p.position.z = z; const m = new THREE.Mesh(new THREE.BoxGeometry(w, len, 0.004), flat(color)); m.position.y = len / 2 - len * 0.15; p.add(m); g.add(p); return p; };
  const hH = hand(R * 0.5, 0.018, 0.029, 0x141410), hM = hand(R * 0.75, 0.012, 0.032, 0x141410), hS = hand(R * 0.8, 0.005, 0.035, 0xa02018);
  CYL(g, 0.012, 0.012, 0.012, 0, 0, 0.036, 'black', 8, { rx: Math.PI / 2 });
  const ck = { g, hH, hM, hS, stopped: !!o.stopped }; CLOCKS.push(ck); g.userData.clock = ck; g.userData.noBake = true;
  setClock(ck, 0); return g;
}
const T0 = 23 * 3600 + 47 * 60;
function setClock(ck, played) {
  let t = T0 + (ck.stopped ? 0 : played), sec = t % 60;
  if (ck.stopped) sec = 21 + (Math.sin(played * 3.1) > 0.92 ? 0.6 : 0); // stuck: the second hand twitches in place
  else sec = Math.floor(sec); // a quartz tick, one jump per second
  const m = (t / 60) % 60, h = (t / 3600) % 12;
  ck.hS.rotation.z = -sec / 60 * Math.PI * 2; ck.hM.rotation.z = -m / 60 * Math.PI * 2; ck.hH.rotation.z = -h / 12 * Math.PI * 2;
}
export function tickClocks(played) { for (let i = CLOCKS.length - 1; i >= 0; i--) { const ck = CLOCKS[i]; if (!ck.g.parent) continue; setClock(ck, played); } }
export function signPlate(lines, w = 0.8, h = 0.3, o = {}) {
  const g = new THREE.Group(); const t = labelTex(lines, { w: o.pw ?? 256, h: o.ph ?? Math.round((o.pw ?? 256) * h / w), bg: o.bg ?? '#c9c4a8', fg: o.fg ?? '#1c1c18', size: o.size ?? 22, border: o.border ?? '#222', stripes: o.stripes });
  const plate = new THREE.Mesh(new THREE.BoxGeometry(w, h, 0.03), [flat(0x555550), flat(0x555550), flat(0x555550), flat(0x555550), labelMat(t, { emissive: o.glow ? 0x888880 : 0 }), flat(0x333330)]);
  plate.castShadow = false; g.add(plate); return g;
}
function mirror__raw(w = 0.7, h = 1.1, covered = true) {
  const g = new THREE.Group(); B(g, w + 0.08, h + 0.08, 0.04, 0, 0, 0, 'woodDark', { cast: false });
  const face = new THREE.Mesh(new THREE.PlaneGeometry(w, h), covered ? mat('fabric', { color: 0xa09890 }) : flat(0x6a7a7a)); face.position.z = 0.025; g.add(face); g.userData.face = face;
  if (covered) { B(g, w + 0.06, 0.1, 0.08, 0, h / 2 - 0.02, 0.03, ['fabric', 0x908880], { cast: false }); }
  return g;
}
// phone: desk/wall phone with a cut cord
function phoneProp__raw(o = {}) {
  const g = new THREE.Group(); B(g, 0.2, 0.08, 0.2, 0, 0.04, 0, ['plastic', o.color ?? 0xb8ae90]); B(g, 0.2, 0.025, 0.07, 0, 0.1, 0, ['plastic', o.color ?? 0xb8ae90]);
  B(g, 0.18, 0.02, 0.18, 0, 0.1, 0.0, 'black', { cast: false }); const rec = new THREE.Group(); rec.position.set(0, 0.12, 0); B(rec, 0.22, 0.035, 0.045, 0, 0, 0, ['plastic', o.color ?? 0xb8ae90]); B(rec, 0.05, 0.05, 0.06, -0.09, -0.018, 0, ['plastic', o.color ?? 0xb8ae90]); B(rec, 0.05, 0.05, 0.06, 0.09, -0.018, 0, ['plastic', o.color ?? 0xb8ae90]);
  g.add(rec); g.userData.receiver = rec; B(g, 0.02, 0.02, 0.22, 0.04, 0.025, 0.18, 'black', { rx: 0.1 }); // cut cord stub
  return g;
}
export function tapeMesh(labelLines = ['TAPE'], tone = 0x8c8678) {
  const g = new THREE.Group(); const t = labelTex(labelLines, { w: 128, h: 80, bg: '#d4cdb0', fg: '#222', size: 18, border: '#554', spread: true }); // text above and below the reels
  const top = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.018, 0.063), [flat(tone), flat(tone), labelMat(t), flat(tone), flat(tone), flat(tone)]); g.add(top);
  B(g, 0.1, 0.006, 0.063, 0, -0.012, 0, ['plastic', 0x3a3a38], { cast: false }); for (const x of [-0.022, 0.022]) CYL(g, 0.012, 0.012, 0.02, x, 0.001, 0.0, 'black', 6, { cast: false }); return g;
}
export function recorderMesh() {
  const g = new THREE.Group(); const m = ['plastic', 0x4a4a46];
  B(g, 0.22, 0.07, 0.13, 0, 0, 0, m); B(g, 0.1, 0.015, 0.075, -0.04, 0.04, 0, ['plastic', 0x23231f]); B(g, 0.19, 0.02, 0.025, 0, 0.04, 0.045, ['metal', 0x888880]);
  for (let i = 0; i < 4; i++) B(g, 0.025, 0.015, 0.02, -0.07 + i * 0.03, 0.04, -0.05, ['plastic', 0xb0a898]); CYL(g, 0.022, 0.022, 0.005, 0.07, 0.04, -0.01, 'black', 8); B(g, 0.06, 0.005, 0.04, 0.07, 0.04, 0.03, ['metal', 0x777770]);
  const led = new THREE.Mesh(boxGeo(0.01, 0.006, 0.01, 1), new THREE.MeshBasicMaterial({ color: 0x331100 })); led.position.set(0.09, 0.04, -0.05); g.add(led); g.userData.led = led; return g;
}
export function passMesh() {
  const g = new THREE.Group(); const t = labelTex(['STATION 09', 'WARD, E.', 'LEVEL 4 — STAFF'], { w: 128, h: 80, bg: '#cdd2c0', fg: '#1a2418', size: 13, border: '#2a3a26', align: 'center' });
  const card = new THREE.Mesh(new THREE.BoxGeometry(0.085, 0.005, 0.054), [flat(0x888c80), flat(0x888c80), labelMat(t), flat(0x888c80), flat(0x888c80), flat(0x888c80)]); g.add(card);
  B(g, 0.085, 0.003, 0.012, 0, 0.004, -0.018, 'black', { cast: false }); return g;
}
export { photoMesh } from './photo.js'; // painted family photographs (see photo.js)
export function paperMesh(lines = ['MEMO'], o = {}) {
  const g = new THREE.Group(); const t = labelTex(lines, { w: 128, h: 160, bg: o.bg ?? '#d6cfb4', fg: '#2a2a24', size: o.size ?? 9, align: 'left', font: '9px Courier New' });
  const m = new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.003, 0.2), [flat(0xcfc8aa), flat(0xcfc8aa), labelMat(t), flat(0xcfc8aa), flat(0xcfc8aa), flat(0xcfc8aa)]); g.add(m); return g;
}
export function folderMesh(label = 'FILE') {
  const g = new THREE.Group(); const t = labelTex([label], { w: 96, h: 64, bg: '#b8a878', fg: '#2a2418', size: 12, border: '#4a4028' });
  const m = new THREE.Mesh(new THREE.BoxGeometry(0.17, 0.012, 0.23), [flat(0xa89a68), flat(0xa89a68), labelMat(t), flat(0xa89a68), flat(0xa89a68), flat(0xa89a68)]); g.add(m); return g;
}
// CRT monitor on a base; returns group with .userData.screen (mesh with CanvasTexture you can redraw)
function crtMonitor__raw(o = {}) {
  const g = new THREE.Group(); const s = o.s ?? 1;
  B(g, 0.46 * s, 0.4 * s, 0.4 * s, 0, 0.2 * s, 0, ['plastic', 0xb0a88c]); B(g, 0.3 * s, 0.1 * s, 0.3 * s, 0, 0.02, 0, ['plastic', 0xa09878]);
  const cv = document.createElement('canvas'); cv.width = 128; cv.height = 96; const ctx = cv.getContext('2d', { willReadFrequently: true }); // CPU-backed: live feeds re-upload it, and a GPU canvas upload stalls the frame ctx.fillStyle = '#000'; ctx.fillRect(0, 0, 128, 96);
  const tx = new THREE.CanvasTexture(cv); tx.magFilter = THREE.NearestFilter; tx.minFilter = THREE.NearestFilter; tx.colorSpace = THREE.SRGBColorSpace; tx.generateMipmaps = false;
  const screenMat = new THREE.MeshBasicMaterial({ map: tx, color: 0x000000 });
  const screen = new THREE.Mesh(new THREE.PlaneGeometry(0.36 * s, 0.28 * s), screenMat); screen.position.set(0, 0.22 * s, 0.201 * s); g.add(screen);
  g.userData.screen = screen; g.userData.canvas = cv; g.userData.ctx = ctx; g.userData.tex = tx; g.userData.screenMat = screenMat; return g;
}
function tvSet__raw() { const g = crtMonitor({ s: 1.5 }); B(g, 0.7, 0.04, 0.5, 0, -0.01, 0, 'woodDark'); return g; }
export function vcr() { const g = new THREE.Group(); B(g, 0.4, 0.08, 0.3, 0, 0.04, 0, ['plastic', 0x2a2a28]); B(g, 0.22, 0.03, 0.01, -0.05, 0.05, 0.151, 'black'); const l = new THREE.Mesh(boxGeo(0.04, 0.012, 0.01, 1), new THREE.MeshBasicMaterial({ color: 0x20ff40 })); l.position.set(0.14, 0.05, 0.152); g.add(l); return g; }
export function breakerBox(o = {}) { // wall box with a big lever (pivot returned)
  const g = new THREE.Group(); B(g, 0.5, 0.7, 0.14, 0, 0, 0, ['metalDark', 0x777c72]); B(g, 0.42, 0.62, 0.02, 0, 0, 0.075, ['metalDark', 0x555a52]);
  const pl = signPlate(['DANGER', '480V'], 0.2, 0.1, { bg: '#c8b030', fg: '#201800', size: 16, pw: 128 }); pl.position.set(0, 0.24, 0.1); g.add(pl);
  const slot = B(g, 0.06, 0.34, 0.02, 0, -0.06, 0.09, 'black'); const lever = new THREE.Group(); lever.position.set(0, -0.06, 0.1); B(lever, 0.04, 0.3, 0.04, 0, 0.15, 0, ['metal', 0x9a9a90]); B(lever, 0.1, 0.07, 0.07, 0, 0.32, 0, ['plastic', 0xa03020]);
  g.add(lever); g.userData.lever = lever; lever.rotation.x = 0.7; return g;
}
export function bigPanel() { const g = new THREE.Group(); B(g, 1.6, 0.9, 0.3, 0, 0, 0, ['metalDark', 0x5a6058]); return g; }
export function button(color = 0xaa2020, r = 0.05) { const g = new THREE.Group(); CYL(g, r + 0.02, r + 0.02, 0.03, 0, 0, 0, ['metalDark', 0x333], 10, { rx: Math.PI / 2 }); const b = CYL(g, r, r, 0.04, 0, 0, 0.02, flat(color, { emissive: color }), 10, { rx: Math.PI / 2 }); g.userData.cap = b; return g; }
export function leverMesh(color = 0xa03020) { const g = new THREE.Group(); B(g, 0.2, 0.08, 0.1, 0, 0, 0, ['metalDark', 0x555a50]); const p = new THREE.Group(); p.position.y = 0.04; B(p, 0.035, 0.3, 0.035, 0, 0.15, 0, ['metal', 0x9a9a90]); B(p, 0.08, 0.07, 0.07, 0, 0.32, 0, ['plastic', color]); g.add(p); g.userData.pivot = p; return g; }
export function toy(kind = 'blocks') {
  const g = new THREE.Group();
  if (kind === 'blocks') { const cols = [0xc04030, 0x3a70b0, 0xd8b030, 0x40a050]; for (let i = 0; i < 4; i++) B(g, 0.09, 0.09, 0.09, (i % 2) * 0.1 - 0.05 + Math.random() * 0.02, 0.045 + (i > 1 ? 0.09 : 0), (i > 1 ? 0.05 : 0) - 0.02, flat(cols[i]), { ry: Math.random() }); }
  else if (kind === 'bear') { B(g, 0.2, 0.22, 0.14, 0, 0.11, 0, ['fabric', 0x9a7a50]); B(g, 0.15, 0.14, 0.14, 0, 0.31, 0, ['fabric', 0xa08358]); B(g, 0.05, 0.05, 0.04, -0.07, 0.4, 0, ['fabric', 0x8a6a40]); B(g, 0.05, 0.05, 0.04, 0.07, 0.4, 0, ['fabric', 0x8a6a40]); B(g, 0.02, 0.02, 0.01, -0.03, 0.32, 0.075, 'black'); B(g, 0.02, 0.02, 0.01, 0.03, 0.32, 0.075, 'black'); }
  else if (kind === 'train') { B(g, 0.3, 0.1, 0.12, 0, 0.07, 0, flat(0xb03828)); B(g, 0.1, 0.12, 0.12, 0.1, 0.17, 0, flat(0x303030)); for (const x of [-0.1, 0.0, 0.1]) CYL(g, 0.03, 0.03, 0.13, x, 0.03, 0, 'black', 6, { rx: Math.PI / 2 }); }
  return g;
}
export function lampDesk() { const g = new THREE.Group(); B(g, 0.14, 0.02, 0.14, 0, 0.01, 0, 'metalDark'); B(g, 0.02, 0.3, 0.02, 0, 0.17, 0, 'metalDark'); B(g, 0.14, 0.1, 0.14, 0, 0.34, 0, flat(0xd8c890)); return g; }

// ---------------- people (low-poly humanoid with pivots) ----------------
function faceTex(kind) {
  const c = document.createElement('canvas'); c.width = 32; c.height = 32; const x = c.getContext('2d');
  const skin = kind === 'echo' ? '#8a8a84' : kind === 'echo2' ? '#9a9a96' : kind.startsWith('woman') ? '#d4ae98' : '#c8a088'; x.fillStyle = skin; x.fillRect(0, 0, 32, 32);
  if (kind === 'echo') { x.fillStyle = '#1a1a1a'; x.fillRect(8, 11, 4, 5); x.fillRect(20, 11, 4, 5); x.fillRect(12, 22, 8, 2); }
  else if (kind === 'echo2') { x.fillStyle = '#0a0a0a'; x.fillRect(6, 10, 6, 8); x.fillRect(19, 9, 7, 10); x.fillRect(10, 21, 12, 6); x.fillStyle = '#aaa'; x.fillRect(8, 12, 2, 2); x.fillRect(22, 12, 2, 2); }
  else if (kind === 'woman' || kind === 'woman_smile') { x.fillStyle = '#2a2018'; x.fillRect(8, 12, 4, 3); x.fillRect(20, 12, 4, 3); x.fillStyle = '#fff'; x.fillRect(9, 12, 1, 1); x.fillRect(21, 12, 1, 1); x.fillStyle = '#a04a40'; if (kind === 'woman_smile') { x.fillRect(11, 22, 10, 2); x.fillRect(10, 21, 1, 1); x.fillRect(21, 21, 1, 1); } else x.fillRect(12, 22, 8, 2); x.fillStyle = '#7a5a40'; x.fillRect(7, 9, 7, 1); x.fillRect(19, 9, 7, 1); }
  else if (kind === 'woman_cry') { x.fillStyle = '#2a2018'; x.fillRect(8, 13, 4, 2); x.fillRect(20, 13, 4, 2); x.fillStyle = '#80b0d8'; x.fillRect(8, 15, 1, 8); x.fillRect(23, 15, 1, 8); x.fillStyle = '#a04a40'; x.fillRect(12, 23, 8, 3); x.fillStyle = '#7a5a40'; x.fillRect(7, 10, 7, 1); x.fillRect(19, 10, 7, 1); }
  else if (kind === 'woman_still') { x.fillStyle = '#f4f4ee'; x.fillRect(7, 11, 6, 5); x.fillRect(19, 11, 6, 5); x.fillStyle = '#14100c'; x.fillRect(9, 12, 2, 3); x.fillRect(21, 12, 2, 3); x.fillStyle = '#a04a40'; x.fillRect(12, 22, 8, 1); x.fillStyle = '#7a5a40'; x.fillRect(7, 8, 7, 1); x.fillRect(19, 8, 7, 1); }
  else { x.fillStyle = '#2a2a2a'; x.fillRect(9, 12, 3, 3); x.fillRect(20, 12, 3, 3); x.fillStyle = '#7a4a40'; x.fillRect(12, 22, 8, 2); x.fillStyle = skin; x.fillStyle = 'rgba(0,0,0,0.2)'; x.fillRect(15, 15, 2, 5); }
  const t = new THREE.CanvasTexture(c); t.magFilter = THREE.NearestFilter; t.colorSpace = THREE.SRGBColorSpace; return t;
}
export function humanoid(o = {}) {
  const kind = o.kind ?? 'man'; const g = new THREE.Group(); const S = o.scale ?? 1;
  const cloth = o.cloth ?? 0x586058, pants = o.pants ?? 0x3a3a40, skin = o.skin ?? (kind.startsWith('echo') ? 0x8a8a84 : 0xc8a088), hair = o.hair ?? 0x2a2018;
  const mc = flat(cloth), mp = flat(pants), ms = flat(skin), mh = flat(hair);
  const L = o.armLen ?? 1; const parts = {};
  const root = new THREE.Group(); g.add(root);
  const hip = new THREE.Group(); hip.position.y = 0.95 * S; root.add(hip); parts.hip = hip;
  const torso = new THREE.Group(); torso.position.y = 0.0; hip.add(torso); parts.torso = torso;
  const tb = new THREE.Mesh(boxGeo(0.42 * S, 0.62 * S, 0.22 * S, 1), mc); tb.position.y = 0.34 * S; tb.castShadow = true; torso.add(tb);
  const neck = new THREE.Mesh(boxGeo(0.1 * S, 0.1 * S, 0.1 * S, 1), ms); neck.position.y = 0.68 * S; torso.add(neck);
  const head = new THREE.Group(); head.position.y = 0.76 * S; torso.add(head); parts.head = head;
  const faceM = new THREE.MeshLambertMaterial({ map: faceTex(kind === 'echo' ? 'echo' : kind === 'echo2' ? 'echo2' : kind.startsWith('woman') ? kind : 'man') });
  const hb = new THREE.Mesh(new THREE.BoxGeometry(0.2 * S, 0.24 * S, 0.22 * S), [ms, ms, ms, ms, faceM, ms]); hb.position.y = 0.11 * S; hb.castShadow = true; head.add(hb);
  if (kind !== 'echo' && kind !== 'echo2') { const hr = new THREE.Mesh(boxGeo(0.22 * S, 0.1 * S, 0.24 * S, 1), mh); hr.position.set(0, 0.23 * S, -0.01 * S); head.add(hr); if (o.longHair) { const hr2 = new THREE.Mesh(boxGeo(0.22 * S, 0.3 * S, 0.08 * S, 1), mh); hr2.position.set(0, 0.1 * S, -0.1 * S); head.add(hr2); } }
  const mkArm = (s) => {
    const sh = new THREE.Group(); sh.position.set(s * 0.26 * S, 0.58 * S, 0); torso.add(sh);
    const ua = new THREE.Mesh(boxGeo(0.1 * S, 0.3 * S * L, 0.1 * S, 1), mc); ua.position.y = -0.15 * S * L; ua.castShadow = true; sh.add(ua);
    const el = new THREE.Group(); el.position.y = -0.3 * S * L; sh.add(el);
    const fa = new THREE.Mesh(boxGeo(0.085 * S, 0.3 * S * L, 0.085 * S, 1), o.sleeveSkin ? ms : mc); fa.position.y = -0.15 * S * L; fa.castShadow = true; el.add(fa);
    const hd = new THREE.Mesh(boxGeo(0.08 * S, 0.1 * S, 0.05 * S, 1), ms); hd.position.y = -0.34 * S * L; el.add(hd); return { sh, el };
  };
  parts.armL = mkArm(-1); parts.armR = mkArm(1);
  const mkLeg = (s) => {
    const hp = new THREE.Group(); hp.position.set(s * 0.1 * S, 0, 0); hip.add(hp);
    const th = new THREE.Mesh(boxGeo(0.15 * S, 0.45 * S, 0.15 * S, 1), mp); th.position.y = -0.225 * S; th.castShadow = true; hp.add(th);
    const kn = new THREE.Group(); kn.position.y = -0.45 * S; hp.add(kn);
    const sn = new THREE.Mesh(boxGeo(0.12 * S, 0.45 * S, 0.12 * S, 1), mp); sn.position.y = -0.225 * S; sn.castShadow = true; kn.add(sn);
    const ft = new THREE.Mesh(boxGeo(0.12 * S, 0.06 * S, 0.24 * S, 1), flat(0x1c1c1c)); ft.position.set(0, -0.47 * S, -0.04 * S); kn.add(ft); return { hp, kn };
  };
  parts.legL = mkLeg(-1); parts.legR = mkLeg(1);
  g.userData.parts = parts; g.userData.S = S; g.userData.faceMat = faceM; return g;
}
export function poseFigure(g, pose = 'stand') {
  const p = g.userData.parts;
  const set = (o, x = 0, y = 0, z = 0) => o.rotation.set(x, y, z);
  set(p.armL.sh); set(p.armR.sh); set(p.armL.el); set(p.armR.el); set(p.legL.hp); set(p.legR.hp); set(p.legL.kn); set(p.legR.kn); set(p.torso); set(p.head);
  if (pose === 'wave') { set(p.armR.sh, 0, 0, -2.9); set(p.armR.el, 0, 0, 0.5); }
  if (pose === 'tilt') { set(p.head, 0, 0, 0.55); set(p.torso, 0.05, 0, -0.08); set(p.armL.sh, 0, 0, 0.12); set(p.armR.sh, 0, 0, -0.12); }
  if (pose === 'sit') { set(p.legL.hp, -1.5, 0, 0); set(p.legR.hp, -1.5, 0, 0); set(p.legL.kn, 1.5, 0, 0); set(p.legR.kn, 1.5, 0, 0); }
  if (pose === 'reach') { set(p.armL.sh, -1.4, 0, 0.05); set(p.armR.sh, -1.4, 0, -0.05); }
  if (pose === 'press') { set(p.armR.sh, -1.5, 0, -0.1); }
}

export function setFace(g, kind) { const m = g.userData.faceMat; if (!m) return; /* a model figure keeps its own face */ if (m.map) m.map.dispose(); m.map = faceTex(kind); m.needsUpdate = true; }

// ---- object scares (audio/objscares.js): every piece of furniture of these kinds is tagged with what it can do ----
export function tagScare(o, kind) { const root = o && o.isObject3D ? o : o && o.group; if (root) root.userData.scare = kind; return o; }
export const cabinet = (...a) => tagScare(cabinet__raw(...a), 'cabinet');
export const locker = (...a) => tagScare(locker__raw(...a), 'locker');
export const shelf = (...a) => tagScare(shelf__raw(...a), 'shelf');
export const bed = (...a) => tagScare(bed__raw(...a), 'bed');
export const wheelchair = (...a) => tagScare(wheelchair__raw(...a), 'wheelchair');
export const radiator = (...a) => tagScare(radiator__raw(...a), 'radiator');
export const speakerBox = (...a) => tagScare(speakerBox__raw(...a), 'speaker');
export const mirror = (...a) => tagScare(mirror__raw(...a), 'mirror');
export const phoneProp = (...a) => tagScare(phoneProp__raw(...a), 'phone');
export const crtMonitor = (...a) => tagScare(crtMonitor__raw(...a), 'crt');
export const tvSet = (...a) => tagScare(tvSet__raw(...a), 'tv');
export const officeChair = (...a) => tagScare(officeChair__raw(...a), 'chair');
export const boxStack = (...a) => tagScare(boxStack__raw(...a), 'boxes');
