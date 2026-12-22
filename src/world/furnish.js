// Second dressing pass: everyday furniture, equipment and clutter that make each space look lived-in and then abandoned.
// Every piece is static and is merged per material at the end of each area (Area.bakeGroup), so the draw-call cost stays small.
// Coordinates are area-local, y = 0 on the floor. Nothing here is interactive; walkways, doors, items and the Echo's routes stay clear.
import * as THREE from 'three';
import { B, CYL, tagScare } from './props.js';
import * as P from './props.js';
import { liven, bakeLive } from './place.js';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { mat, flat, glow, labelTex, labelMat } from '../engine/textures.js';
import { Kit, nextRng, fillRect, fillBoard, POOLS } from './clutter.js';
const pick2 = (a, r) => a[Math.floor(r() * a.length) % a.length];

const rng = (seed) => { let s = (Math.abs(Math.floor(seed)) % 2147483646) + 1; return () => { s = (s * 16807) % 2147483647; return s / 2147483647; }; };
const TAU = Math.PI * 2;
// a box whose label texture covers each face once (B's boxGeo tiles textures by size, which crops a label)
const LB = (g, w, h, d, x, y, z, m, o = {}) => { const mesh = B(g, w, h, d, x, y, z, m, o); mesh.geometry = new THREE.BoxGeometry(w, h, d); return mesh; };

// ============================ props ============================
function vending__raw() { // drinks machine, front +z
  const g = new THREE.Group(); B(g, 0.9, 1.85, 0.8, 0, 0.925, 0, ['metal', 0x8a2a22]);
  B(g, 0.56, 1.15, 0.004, -0.12, 1.12, 0.402, flat(0x1c2626)); const cols = [0xc03028, 0x2a5aa0, 0xd8c030, 0x30a050, 0xe0e0d8]; // the display: dark back, cans, glass
  for (let r = 0; r < 5; r++) for (let c = 0; c < 4; c++) if ((r * 7 + c * 3) % 5) B(g, 0.07, 0.11, 0.02, -0.33 + c * 0.14, 0.66 + r * 0.22, 0.415, flat(cols[(r + c) % 5]), { cast: false });
  B(g, 0.56, 1.15, 0.006, -0.12, 1.12, 0.434, flat(0x8aa8a8, { transparent: true, opacity: 0.22 }), { cast: false });
  B(g, 0.2, 0.85, 0.02, 0.31, 1.1, 0.405, ['metalDark', 0x3a3a38]); B(g, 0.05, 0.05, 0.02, 0.31, 1.25, 0.42, flat(0x888878)); B(g, 0.12, 0.03, 0.02, 0.31, 1.05, 0.42, 'black');
  B(g, 0.5, 0.13, 0.03, -0.12, 0.3, 0.41, 'black'); LB(g, 0.86, 0.2, 0.02, 0, 1.72, 0.405, labelMat(labelTex(['ICE COLD', 'DRINKS'], { w: 128, h: 32, bg: '#e8e0c8', fg: '#a01810', size: 12 }), { emissive: 0x301010 }));
  return g;
}
function waterCooler__raw() {
  const g = new THREE.Group(); B(g, 0.32, 0.95, 0.32, 0, 0.475, 0, ['plastic', 0xd8d0b8]); CYL(g, 0.13, 0.13, 0.42, 0, 1.16, 0, flat(0x7a9ab0), 10);
  CYL(g, 0.05, 0.05, 0.06, 0, 0.98, 0, flat(0x5a7a90), 8); B(g, 0.04, 0.05, 0.04, -0.06, 0.8, 0.17, flat(0x3050c0)); B(g, 0.04, 0.05, 0.04, 0.06, 0.8, 0.17, flat(0xc03030)); B(g, 0.22, 0.02, 0.12, 0, 0.65, 0.14, ['metalDark', 0x555]);
  return g;
}
export function bench(len = 1.8, o = {}) { // seat with backrest toward -z, faces +z
  const g = new THREE.Group(); const w = o.mat ?? ['wood', 0x9a8466];
  B(g, len, 0.05, 0.42, 0, 0.45, 0, w); if (o.back !== false) { B(g, len, 0.28, 0.04, 0, 0.76, -0.19, w); for (const s of [-1, 1]) B(g, 0.04, 0.34, 0.03, s * (len / 2 - 0.08), 0.62, -0.19, ['metalDark', 0x444]); }
  for (const s of [-1, 1]) { B(g, 0.04, 0.45, 0.04, s * (len / 2 - 0.08), 0.225, -0.16, ['metalDark', 0x444]); B(g, 0.04, 0.45, 0.04, s * (len / 2 - 0.08), 0.225, 0.16, ['metalDark', 0x444]); }
  return g;
}
export function plant(dead = true) {
  const g = new THREE.Group(); CYL(g, 0.19, 0.14, 0.345, 0, 0.1725, 0, flat(0x8a4a30), 9); CYL(g, 0.17, 0.17, 0.02, 0, 0.35, 0, flat(0x2a2016), 9);
  const r = rng(77); for (let i = 0; i < 6; i++) { const h = 0.4 + r() * 0.6; const st = B(g, 0.02, h, 0.02, (r() - 0.5) * 0.12, 0.36 + h / 2, (r() - 0.5) * 0.12, flat(dead ? 0x5a4a2a : 0x3a5a2a), { cast: false }); st.rotation.z = (r() - 0.5) * 0.7; st.rotation.x = (r() - 0.5) * 0.7;
    if (dead) B(g, 0.12, 0.01, 0.06, (r() - 0.5) * 0.5, 0.005 + i * 0.0015, (r() - 0.5) * 0.5, flat(0x6a5a30), { cast: false, ry: r() * 3 }); else B(g, 0.16, 0.02, 0.08, st.position.x, 0.36 + h, st.position.z, flat(0x4a7a3a), { cast: false, ry: r() * 3 }); }
  return g;
}
function trashBin__raw(full = true, seed = 5) { // open steel bin: thin wall (dark inside), a bottom, crumpled paper and rubbish inside
  const g = new THREE.Group(); const r = rng(seed);
  const wall = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.15, 0.5, 10, 1, true), mat('metalDark', { color: 0x6a6e66, side: THREE.DoubleSide })); wall.position.y = 0.25; wall.castShadow = true; wall.receiveShadow = true; g.add(wall);
  const rim = new THREE.Mesh(new THREE.TorusGeometry(0.18, 0.008, 4, 12), mat('metal', { color: 0x8a8e86 })); rim.rotation.x = Math.PI / 2; rim.position.y = 0.5; g.add(rim);
  CYL(g, 0.146, 0.146, 0.012, 0, 0.007, 0, ['metalDark', 0x3a3c38], 10); // the bottom sits just inside the wall (no shared faces)
  const level = full ? 0.18 + r() * 0.14 : 0.04 + r() * 0.04, paper = [0xd8d0b8, 0xc8c0a0, 0xe0d8c8, 0xb8b0a0];
  for (let i = 0; i < (full ? 9 : 3); i++) { const k = 0.035 + r() * 0.025, y = 0.012 + k + (level - 0.03) * (i / 9), rr = (0.13 - k) * Math.sqrt(r()), a = r() * Math.PI * 2;
    const ball = new THREE.Mesh(new THREE.IcosahedronGeometry(k, 0), flat(paper[i % 4])); ball.position.set(Math.cos(a) * rr, y, Math.sin(a) * rr); ball.rotation.set(r() * 3, r() * 3, 0); ball.scale.y = 0.7 + r() * 0.3; g.add(ball); }
  if (full) { B(g, 0.06, 0.1, 0.03, 0.03, level + 0.02, -0.02, flat(0x8a3020), { rz: 0.5, cast: false }); B(g, 0.12, 0.004, 0.16, -0.03, level + 0.04, 0.02, flat(0xd8d0b8), { rx: 0.3, cast: false }); }
  return g;
}
export function coatRack(withCoat = true) {
  const g = new THREE.Group(); CYL(g, 0.025, 0.025, 1.8, 0, 0.9, 0, 'woodDark', 6); for (let i = 0; i < 4; i++) B(g, 0.5, 0.03, 0.04, 0, 0.015 + i * 0.004, 0, 'woodDark', { ry: i * Math.PI / 4 });
  for (let i = 0; i < 4; i++) B(g, 0.18, 0.02, 0.02, 0, 1.72, 0, 'woodDark', { ry: i * Math.PI / 2 + 0.4, rz: 0.4 });
  if (withCoat) { B(g, 0.36, 0.9, 0.12, 0.08, 1.2, 0.0, ['fabric', 0x4a4438], { rz: -0.05 }); B(g, 0.2, 0.12, 0.13, 0.08, 1.68, 0, ['fabric', 0x4a4438]); }
  return g;
}
export function noticeBoard(w = 1.2, h = 0.8, seed = 3) { // wall piece, front +z, depth 0.04
  const g = new THREE.Group(); B(g, w + 0.06, h + 0.06, 0.03, 0, 0, 0, 'woodDark', { cast: false }); B(g, w, h, 0.01, 0, 0, 0.018, flat(0x9a7a50), { cast: false });
  const r = rng(seed); const tones = [0xe0d8c0, 0xd8d0a8, 0xe8e0d0, 0xc8d0d8, 0xe0c8a0];
  for (let i = 0; i < 7; i++) { const pw = 0.14 + r() * 0.12, ph = 0.18 + r() * 0.1; const x = (r() - 0.5) * (w - pw), y = (r() - 0.5) * (h - ph);
    const t = labelTex(['MEMO', '— — —', '— — — —', '— —'], { w: 32, h: 40, bg: '#' + tones[i % 5].toString(16), fg: '#333', size: 6, font: '6px Courier New' });
    LB(g, pw, ph, 0.004, x, y, 0.026 + i * 0.0015, labelMat(t), { cast: false, rz: (r() - 0.5) * 0.15 }); B(g, 0.015, 0.015, 0.01, x, y + ph / 2 - 0.02, 0.034 + i * 0.0015, flat([0xc02020, 0x2040c0, 0x20a040][i % 3]), { cast: false }); }
  return g;
}
export function framedPicture(w = 0.5, h = 0.38, kind = 0) { // wall piece, front +z
  const g = new THREE.Group(); B(g, w + 0.05, h + 0.05, 0.025, 0, 0, 0, ['woodDark', 0x6a5038], { cast: false });
  const pal = [[0x8aa0b0, 0x4a6a3a, 0x7a6a4a], [0xc8a070, 0x8a5a3a, 0x4a3a2a], [0x6a7a8a, 0x8a8a80, 0x3a3a30]][kind % 3];
  B(g, w, h * 0.55, 0.004, 0, h * 0.225, 0.014, flat(pal[0]), { cast: false }); B(g, w, h * 0.45, 0.004, 0, -h * 0.275, 0.014, flat(pal[1]), { cast: false }); B(g, w * 0.3, h * 0.3, 0.004, w * 0.15, -h * 0.05, 0.017, flat(pal[2]), { cast: false });
  return g;
}
export function poster(lines, w = 0.5, h = 0.7, o = {}) { // wall piece, front +z
  const g = new THREE.Group(); const t = labelTex(lines, { w: o.pw ?? 96, h: o.ph ?? Math.round((o.pw ?? 96) * h / w), bg: o.bg ?? '#d8d0b0', fg: o.fg ?? '#2a2018', size: o.size ?? 10, border: o.border ?? '#5a4a30', stripes: o.stripes });
  LB(g, w, h, 0.004, 0, 0, 0, labelMat(t), { cast: false, rz: o.tilt ?? 0 }); return g;
}
// a hinged door: a pivot on the hinge edge (x, y, z), the leaf toward side*x, front +z. Opened by hingeBehavior (place.js liven).
export function leaf(g, side, x, y, z, w, h, t, m, o = {}) {
  const pv = new THREE.Group(); pv.position.set(x, y, z); g.add(pv); const hy = o.handleY ?? h / 2;
  B(pv, w, h, t, side * w / 2, h / 2, t / 2, m);
  if (o.handle !== false) B(pv, 0.02, Math.min(0.14, h * 0.3), 0.025, side * (w - 0.045), hy, t + 0.0125, o.handleMat ?? 'metal', { cast: false });
  if (o.vents) for (let i = 0; i < 4; i++) B(pv, w * 0.55, 0.012, 0.004, side * w / 2, h - 0.2 - i * 0.04, t + 0.002, flat(0x2a2c28), { cast: false });
  pv.userData.hinge = { side, w, h, metal: !!o.metal, y0: h / 2, handleY: hy, max: o.max ?? 1.6 }; return pv;
}
const dim = (c, k = 0.55) => { const q = new THREE.Color(c); q.multiplyScalar(k); return q.getHex(); };
// what stands on one shelf of a cupboard: [x0, x1] along the width, the shelf top y, the usable depth [zb, zf], clear height
const BOARD = { parts: 'tech', food: 'kitchen', chem: 'pharmacy', tools: 'tech', lab: 'lab', supply: 'supply', medical: 'medical', records: 'records', film: 'film' };
function shelfFill(g, kind, x0, x1, y, zb, zf, ch, r, kit) {
  // the detailed kinds come from the clutter kit (labelled jars, clear parts boxes, cans...), one geometry per cupboard
  if (kit && BOARD[kind]) { fillBoard(kit, r, BOARD[kind], x0 + 0.01, x1 - 0.01, y, zb + 0.004, zf - 0.004, ch, { max: 3 + Math.floor(r() * 5) }); return; }
  const D = zf - zb, zc = (zb + zf) / 2; let x = x0 + 0.02;
  const put = (w, h, d, m, o = {}) => { if (x + w > x1 - 0.01 || h > ch - 0.02) return false; B(g, w, h, d, x + w / 2, y + h / 2 + 0.001, o.z ?? (zb + d / 2 + 0.01), m, { cast: false, ry: o.ry }); x += w + (o.gap ?? 0.004); return true; };
  const cyl = (rad, h, m, z) => { if (x + 2 * rad > x1 - 0.01 || h > ch - 0.02) return false; CYL(g, rad, rad, h, x + rad, y + h / 2 + 0.001, z ?? zc, m, 8, { cast: false }); x += 2 * rad + 0.012; return true; };
  if (kind === 'files') { const cols = [0x2a4a7a, 0x7a2a2a, 0x2a5a3a, 0x8a7a3a, 0x3a3a3a]; while (r() < 0.85 && put(0.05 + r() * 0.025, Math.min(ch - 0.04, 0.3), Math.min(D - 0.02, 0.25), ['plastic', cols[Math.floor(r() * 5)]])); x += 0.03; if (r() < 0.7) { const n = 2 + Math.floor(r() * 4); if (x + 0.22 < x1 - 0.01) for (let k = 0; k < n; k++) B(g, 0.21, 0.018, 0.28, x + 0.11, y + 0.01 + k * 0.019, zc, ['paper', [0xd8d0b8, 0xc8c0a0, 0xe0d8c8][k % 3]], { cast: false, ry: (r() - 0.5) * 0.12 }); x += 0.24; } put(Math.min(0.3, x1 - x - 0.02), Math.min(ch - 0.04, 0.24), Math.min(D - 0.02, 0.3), ['paper', 0xa88a5a]); 
    if (kit && x < x1 - 0.12 && r() < 0.5) fillRect(kit, r, POOLS[pick2(['office', 'records', 'office'], r)], x, x1 - 0.01, zb + 0.004, zf - 0.004, y, ch - 0.02, { max: 2, flip: false, rotP: 0.2 }); }
  else if (kind === 'tapes') { while (put(0.03, 0.19, 0.105, flat(r() < 0.2 ? 0x2a2a30 : 0x141416), { gap: 0.002, z: zf - 0.07 })); }
  else if (kind === 'food') { while (r() < 0.9) { const k = r(); if (k < 0.4 ? !cyl(0.04, 0.11, flat([0xc8a040, 0x8a3020, 0xd8d0c0][Math.floor(r() * 3)])) : k < 0.7 ? !put(0.07, 0.2, 0.07, flat([0xe0e0d8, 0xc84020][Math.floor(r() * 2)])) : !cyl(0.03, 0.25, flat(0x3a6a3a))) break; } }
  else if (kind === 'chem') { while (r() < 0.92) { if (r() < 0.6 ? !cyl(0.035, 0.14 + r() * 0.08, flat([0x6a4a2a, 0xe0e0d8, 0x4a6a8a, 0x2a2a2a][Math.floor(r() * 4)])) : !put(0.25, 0.05, Math.min(0.3, D - 0.02), flat(0x2a2e2a))) break; } }
  else if (kind === 'parts') { while (r() < 0.9) { const k = r(); if (k < 0.5 ? !put(0.12, 0.08, 0.16, flat([0x5a5e58, 0x9a8a40, 0x6a2a20][Math.floor(r() * 3)])) : k < 0.8 ? !put(0.25, 0.12, 0.2, ['plastic', 0x7a3a2a]) : !cyl(0.07, 0.06, flat(0x8a5a2a))) break; } }
  else if (kind === 'linen') { while (r() < 0.9) { const n = 2 + Math.floor(r() * 4), w = 0.3; if (x + w > x1 - 0.01) break; for (let k = 0; k < n && 0.06 * (k + 1) < ch - 0.03; k++) B(g, w - 0.02 * (k % 2), 0.055, Math.min(0.3, D - 0.03), x + w / 2, y + 0.028 + k * 0.057, zc, ['fabric', [0xe8e8e0, 0xd8dcd8, 0xc8d0d8][k % 3]], { cast: false }); x += w + 0.02; } }
  else if (kind === 'tools') { put(0.45, 0.2, 0.22, flat(0xa02820)); while (r() < 0.8 && cyl(0.06, 0.18, flat([0x6a6a40, 0x3a5a7a][Math.floor(r() * 2)]))); }
}
// a hollow cupboard with shelves and things on them, and doors that open (front +z). kind = what is inside.
function cupboard__raw(w = 0.9, h = 1.9, d = 0.45, o = {}) {
  const g = new THREE.Group(), color = o.color ?? 0x7a8478, isWood = o.mat === 'wood', m = [o.mat ?? 'metalDark', color], inn = [isWood ? 'woodDark' : o.mat === 'plastic' ? 'plastic' : 'metalDark', dim(color, o.mat === 'plastic' ? 0.85 : 0.55)], t = 0.02, r = rng(o.seed ?? Math.round(w * 97 + h * 31 + d * 13 + color % 97));
  B(g, w - 2 * t, h - 0.08, 0.012, 0, 0.06 + (h - 0.08) / 2, -d / 2 + 0.006, inn); // back
  for (const sx of [-1, 1]) B(g, t, h, d, sx * (w / 2 - t / 2), h / 2, 0, m);
  B(g, w - 2 * t, t, d, 0, h - t / 2, 0, m); B(g, w - 2 * t, 0.06, d, 0, 0.03, 0, m);
  const kind = o.fill ?? 'files', zb = -d / 2 + 0.012, zf = d / 2 - 0.03, levels = [0.06];
  if (kind === 'clothes') { // a rail with things hanging from it, a shelf above, shoes on the floor
    const ry = h - 0.32; CYL(g, 0.012, 0.012, w - 2 * t, 0, ry, 0, 'metal', 6, { rz: Math.PI / 2, cast: false }); B(g, w - 2 * t, 0.015, d - t - 0.03, 0, h - 0.24, (t - 0.03) / 2, inn, { cast: false });
    const cols = o.clothes ?? [0x6a7a9a, 0xb84a3a, 0x3a5a3a, 0xd8c8a8, 0x4a4a6a]; let x = -w / 2 + t + 0.08;
    for (let i = 0; x < w / 2 - t - 0.06; i++) { const gl = 0.55 + r() * 0.3, gw = 0.035 + r() * 0.02; B(g, 0.004, 0.06, d * 0.6, x, ry - 0.04, 0, 'metal', { cast: false }); B(g, gw, gl, Math.min(0.42, d - 0.1), x, ry - 0.07 - gl / 2, 0, ['fabric', cols[i % cols.length]], { cast: false }); x += gw + 0.05 + r() * 0.05; }
    for (const sx of [-0.12, 0.02]) B(g, 0.09, 0.08, 0.22, sx, 0.06 + 0.041, 0.02, flat(0x3a2a20), { cast: false });
    for (let k = 0; k < 3; k++) B(g, 0.3 - 0.02 * k, 0.05, 0.26, -0.05, h - 0.24 + 0.0075 + 0.026 + k * 0.052, 0, ['fabric', cols[(k + 2) % cols.length]], { cast: false });
  } else {
    const ns = o.shelves ?? (h > 1.4 ? 3 : 1); for (let i = 1; i <= ns; i++) { const y = 0.06 + (h - 0.06 - t) * i / (ns + 1); B(g, w - 2 * t, 0.015, d - 0.012 - 0.03, 0, y, (0.012 - 0.03) / 2, inn, { cast: false }); levels.push(y + 0.0075); }
    const kit = new Kit(), kr = nextRng(); for (let i = 0; i < levels.length; i++) { const top = i + 1 < levels.length ? levels[i + 1] - 0.0075 : h - t; if (r() < (o.full ?? 0.85)) shelfFill(g, kind, -w / 2 + t, w / 2 - t, levels[i], zb, zf, top - levels[i], kr, kit); }
    if (kit.n) g.add(kit.build());
  }
  const lh = h - 0.075, lt = isWood ? 0.022 : 0.018, lm = o.leafMat ?? m, lo = { metal: !isWood, vents: o.vents ?? (!isWood && h > 1.4), handleMat: isWood ? ['metal', 0xc8b070] : 'metal', handleY: Math.min(lh / 2, 1.05), max: o.max };
  const pv = o.single ? [leaf(g, 1, -w / 2, 0.065, d / 2, w - 0.004, lh, lt, lm, { ...lo, handleY: o.handleY ?? lo.handleY })] : [leaf(g, 1, -w / 2, 0.065, d / 2, w / 2 - 0.003, lh, lt, lm, lo), leaf(g, -1, w / 2, 0.065, d / 2, w / 2 - 0.003, lh, lt, lm, lo)];
  if (o.ajar) pv[pv.length - 1].userData.hinge.ajar = o.ajar;
  g.userData.doors = pv; g.userData.cupboard = kind; return g;
}
function metalCabinet__raw(w = 0.9, h = 1.9, d = 0.45, color = 0x7a8478, fill = 'files', o = {}) { return cupboard(w, h, d, { color, fill, ...o }); }
function wardrobe__raw(w = 1.0, h = 1.9, d = 0.55, color = 0xb89870) { return cupboard(w, h, d, { color, mat: 'wood', fill: 'clothes' }); }
function typewriter__raw() {
  const g = new THREE.Group(); B(g, 0.42, 0.1, 0.32, 0, 0.05, 0, ['plastic', 0x3a3e3a]); B(g, 0.38, 0.06, 0.12, 0, 0.13, -0.08, ['plastic', 0x30342f]);
  CYL(g, 0.03, 0.03, 0.44, 0, 0.17, -0.1, 'black', 8, { rz: Math.PI / 2 }); B(g, 0.21, 0.004, 0.18, 0, 0.27, -0.12, flat(0xe8e0c8), { rx: -0.5, cast: false });
  for (let r = 0; r < 3; r++) for (let c = 0; c < 9; c++) B(g, 0.025, 0.012, 0.022, -0.14 + c * 0.035, 0.105 + r * 0.008, 0.05 + r * 0.035, flat(0xd8d4c0), { cast: false });
  return g;
}
export function mug(color = 0xd8d0c0) { const g = new THREE.Group(); CYL(g, 0.04, 0.035, 0.09, 0, 0.045, 0, flat(color), 8); CYL(g, 0.034, 0.034, 0.003, 0, 0.0905, 0, flat(0x2a1a10), 8, { cast: false }); return g; }
export function ashtray() { const g = new THREE.Group(); CYL(g, 0.07, 0.06, 0.03, 0, 0.015, 0, flat(0x8a8a80), 8); for (let i = 0; i < 4; i++) B(g, 0.04, 0.01, 0.01, (i - 1.5) * 0.02, 0.035, 0.01 * i, flat(0xd8d0c0), { ry: i, cast: false }); return g; }
function cart__raw(o = {}) { // utility trolley with two shelves, length along x
  const g = new THREE.Group(); const m = o.mat ?? ['metal', 0xa8aca4]; for (const y of [0.22, 0.82]) B(g, 0.9, 0.03, 0.5, 0, y, 0, m);
  for (const [x, z] of [[-0.42, -0.22], [0.42, -0.22], [-0.42, 0.22], [0.42, 0.22]]) { B(g, 0.025, 0.82, 0.025, x, 0.43, z, m); CYL(g, 0.04, 0.04, 0.03, x, 0.04, z, 'black', 6, { rx: Math.PI / 2 }); }
  B(g, 0.025, 0.3, 0.5, -0.46, 0.98, 0, m, { cast: false });
  const load = o.load ?? 'boxes', r = rng(o.seed ?? 11);
  if (load === 'boxes') { for (let i = 0; i < 3; i++) B(g, 0.26, 0.2, 0.3, -0.28 + i * 0.28, 0.94, (r() - 0.5) * 0.1, ['paper', 0xa89870], { ry: (r() - 0.5) * 0.3 }); B(g, 0.5, 0.22, 0.34, 0.1, 0.35, 0, ['paper', 0x9a8a68]); }
  else if (load === 'linen') { for (let i = 0; i < 4; i++) B(g, 0.36, 0.08, 0.3, -0.2 + (i % 2) * 0.4, 0.88 + Math.floor(i / 2) * 0.08, 0, ['bed', 0xd8d8cc]); B(g, 0.6, 0.18, 0.4, 0, 0.33, 0, ['bed', 0xc8c8bc]); }
  else if (load === 'folders') { for (let i = 0; i < 9; i++) B(g, 0.05, 0.28, 0.24, -0.38 + i * 0.09, 0.98, 0, ['paper', [0xb8a878, 0xa89868, 0xc8b888][i % 3]], { rz: (r() - 0.5) * 0.3 }); B(g, 0.7, 0.2, 0.34, 0, 0.34, 0, ['paper', 0xa89870]); }
  else if (load === 'tools') { B(g, 0.3, 0.02, 0.2, -0.2, 0.845, 0, flat(0xc8ccc8)); for (let i = 0; i < 4; i++) B(g, 0.12, 0.012, 0.02, -0.25 + i * 0.03, 0.861 + i * 0.002, 0, flat(0xd8dcd8), { ry: i * 0.3 }); B(g, 0.22, 0.14, 0.16, 0.2, 0.91, 0, flat(0xa02820)); }
  return g;
}
function mopBucket__raw() { const g = new THREE.Group(); CYL(g, 0.2, 0.17, 0.32, 0, 0.18, 0, flat(0xc8a020), 9); CYL(g, 0.17, 0.17, 0.01, 0, 0.3, 0, flat(0x4a4a38), 9, { cast: false }); B(g, 0.025, 1.4, 0.025, 0.05, 0.85, 0.02, 'woodDark', { rz: 0.25 }); B(g, 0.18, 0.12, 0.1, -0.12, 0.2, 0.02, flat(0x9a9480)); return g; }
export function wetFloorSign() { const g = new THREE.Group(); const t = labelTex(['CAUTION', 'WET FLOOR'], { w: 48, h: 64, bg: '#e0c020', fg: '#201800', size: 8 }); LB(g, 0.3, 0.6, 0.02, 0, 0.3, 0.1, labelMat(t), { rx: -0.3 }); LB(g, 0.3, 0.6, 0.02, 0, 0.3, -0.1, labelMat(t), { rx: 0.3, ry: Math.PI }); return g; }
function stepLadder__raw(h = 1.6, leaning = false) {
  const g = new THREE.Group(); const m = ['metal', 0xa8a8a0];
  if (leaning) { for (const s of [-1, 1]) B(g, 0.04, h, 0.03, s * 0.2, h / 2, 0, m); for (let i = 1; i < h / 0.28; i++) B(g, 0.4, 0.025, 0.04, 0, i * 0.28, 0, m); return g; }
  for (const s of [-1, 1]) { B(g, 0.04, h, 0.04, s * 0.22, h / 2, 0.22, m, { rx: -0.25 }); B(g, 0.04, h, 0.04, s * 0.22, h / 2, -0.22, m, { rx: 0.25 }); }
  for (let i = 1; i < 5; i++) B(g, 0.44, 0.025, 0.1, 0, i * h / 5.2, 0.22 - i * 0.045, m);
  B(g, 0.5, 0.04, 0.2, 0, h - 0.02, 0, flat(0x9a3020));
  return g;
}
export function fallenTile(ceilY, seed = 1) { // a ceiling panel lying on the floor, a black gap above it, and plaster crumbs
  const g = new THREE.Group(); const r = rng(seed); B(g, 0.6, 0.015, 0.6, 0.15, 0.03, 0.1, 'ceiling', { rx: 0.08, ry: r() * 3, rz: 0.05 });
  B(g, 0.6, 0.004, 0.6, 0, ceilY - 0.004, 0, flat(0x050505), { cast: false });
  for (let i = 0; i < 8; i++) { const s = 0.03 + r() * 0.06; B(g, s, s * 0.6, s, (r() - 0.5) * 1.0, s * 0.3, (r() - 0.5) * 1.0, flat(0xb8b4a8), { ry: r() * 3 }); }
  B(g, 0.06, 0.8, 0.02, 0.05, ceilY - 0.4, 0.2, flat(0x2a2a28), { rz: 0.4, cast: false }); // a cable hanging down
  return g;
}
export function cableCoil(color = 0x1a1a1a) { const g = new THREE.Group(); for (let i = 0; i < 3; i++) { const t = new THREE.Mesh(new THREE.TorusGeometry(0.22 - i * 0.03, 0.025, 4, 12), flat(color)); t.rotation.x = Math.PI / 2; t.position.y = 0.025 + i * 0.03; t.castShadow = true; g.add(t); } return g; }
function toolbox__raw() { const g = new THREE.Group(); B(g, 0.45, 0.2, 0.22, 0, 0.1, 0, flat(0xa02820)); B(g, 0.46, 0.03, 0.23, 0, 0.21, 0, flat(0x8a2018)); B(g, 0.2, 0.04, 0.03, 0, 0.25, 0, 'black'); return g; }
function gasCylinder__raw(color = 0x3a6a4a) { const g = new THREE.Group(); CYL(g, 0.12, 0.12, 1.3, 0, 0.65, 0, flat(color), 9); CYL(g, 0.12, 0.05, 0.1, 0, 1.35, 0, flat(color), 9); CYL(g, 0.03, 0.03, 0.12, 0, 1.45, 0, 'metal', 6); return g; }
export function crate(s = 0.7, seed = 1) { const g = new THREE.Group(); const r = rng(seed); B(g, s, s * 0.8, s, 0, s * 0.4, 0, ['wood', 0x9a8060]); for (const y of [0.15, 0.65]) B(g, s + 0.02, 0.06, s + 0.02, 0, s * 0.8 * y, 0, ['woodDark', 0x7a6448]); if (r() < 0.5) B(g, s * 0.6, 0.2, s * 0.6, 0, s * 0.8 + 0.1, 0, ['paper', 0xa89870], { ry: r() }); return g; }
export function pallet() { const g = new THREE.Group(); for (let i = 0; i < 5; i++) B(g, 1.2, 0.025, 0.12, 0, 0.13, -0.4 + i * 0.2, ['wood', 0xa08a64]); for (const z of [-0.45, 0, 0.45]) B(g, 1.2, 0.1, 0.1, 0, 0.06, z, ['wood', 0x8a7454]); return g; }
function barrel__raw(color = 0x8a5a3a, tipped = false) { const g = new THREE.Group(); const b = CYL(g, 0.3, 0.3, 0.9, 0, 0.45, 0, ['rust', color], 10); for (const y of [0.2, 0.7]) CYL(g, 0.31, 0.31, 0.03, 0, y, 0, ['metalDark', 0x4a3a2a], 10); if (tipped) { g.children.forEach((c) => { c.position.set(c.position.y - 0.45, 0.3, 0); c.rotation.z = Math.PI / 2; }); } return g; }
export function tirePile(n = 3) { const g = new THREE.Group(); for (let i = 0; i < n; i++) { const t = new THREE.Mesh(new THREE.TorusGeometry(0.3, 0.11, 5, 12), flat(0x161616)); t.rotation.x = Math.PI / 2; t.position.set((i % 2) * 0.05, 0.11 + i * 0.2, 0); t.castShadow = true; g.add(t); } return g; }
export function cone(fallen = false) { const g = new THREE.Group(); B(g, 0.32, 0.03, 0.32, 0, 0.015, 0, flat(0xc04818)); CYL(g, 0.03, 0.14, 0.5, 0, 0.27, 0, flat(0xd85a20), 8); CYL(g, 0.085, 0.1, 0.07, 0, 0.27, 0, flat(0xe8e8e0), 8); if (fallen) { g.rotation.z = Math.PI / 2 - 0.1; g.position.y = 0.15; } return g; }
export function sandbags(len = 1.4) { const g = new THREE.Group(); const r = rng(9); for (let row = 0; row < 3; row++) for (let i = 0; i < Math.round(len / 0.45) - (row % 2); i++) B(g, 0.44, 0.15, 0.3, -len / 2 + 0.22 + i * 0.45 + (row % 2) * 0.22, 0.075 + row * 0.14, (r() - 0.5) * 0.04, ['fabric', 0x9a8a68], { ry: (r() - 0.5) * 0.15 }); return g; }
function generator__raw() { const g = new THREE.Group(); B(g, 1.4, 0.9, 0.8, 0, 0.55, 0, ['metal', 0x9a8a30]); B(g, 1.5, 0.06, 0.9, 0, 0.08, 0, ['metalDark', 0x333]); CYL(g, 0.05, 0.05, 0.5, 0.5, 1.2, -0.2, ['rust', 0x555], 6); B(g, 0.4, 0.3, 0.02, -0.35, 0.65, 0.41, flat(0x2a2a28)); for (const s of [-1, 1]) CYL(g, 0.12, 0.12, 0.08, s * 0.6, 0.12, 0.46, 'black', 8, { rx: Math.PI / 2 }); return g; }
export function cableReel() { const g = new THREE.Group(); for (const s of [-1, 1]) CYL(g, 0.55, 0.55, 0.05, s * 0.3, 0.55, 0, ['wood', 0x9a8060], 12, { rz: Math.PI / 2 }); CYL(g, 0.32, 0.32, 0.56, 0, 0.55, 0, flat(0x222222), 10, { rz: Math.PI / 2 }); return g; }
export function dumpster() { const g = new THREE.Group(), m = ['metal', 0x3a5a40], t = 0.04;
  for (const sz of [-1, 1]) B(g, 1.8, 1.0, t, 0, 0.6, sz * (0.55 - t / 2), m); for (const sx of [-1, 1]) B(g, t, 1.0, 1.1 - 2 * t, sx * (0.9 - t / 2), 0.6, 0, m); B(g, 1.8 - 2 * t, t, 1.1 - 2 * t, 0, 0.12, 0, ['metalDark', 0x2a3a2a]);
  for (const [x, z, s, c] of [[-0.45, -0.1, 0.32, 0x1a1a1a], [0.1, 0.08, 0.34, 0x22241e], [0.5, -0.15, 0.3, 0x1a1a1a], [-0.1, -0.2, 0.28, 0x3a3a34]]) { const b = new THREE.Mesh(new THREE.IcosahedronGeometry(s, 1), flat(c)); b.scale.set(1.1, 0.75, 1); b.position.set(x, 0.14 + s * 0.75, z); b.castShadow = true; g.add(b); }
  B(g, 0.92, 0.04, 1.15, -0.45, 1.12, 0, ['plastic', 0x2a3a2a]); B(g, 0.92, 0.04, 1.15, 0.47, 1.684, -0.705, ['plastic', 0x2a3a2a], { rx: -1.844 });
  for (const x of [-0.75, 0.75]) for (const z of [-0.45, 0.45]) CYL(g, 0.06, 0.06, 0.05, x, 0.06, z, 'black', 6, { rx: Math.PI / 2 }); return g; }
export function jersey(len = 2) { const g = new THREE.Group(); B(g, len, 0.3, 0.6, 0, 0.15, 0, ['concrete', 0xa8a8a0]); B(g, len, 0.5, 0.25, 0, 0.55, 0, ['concrete', 0xa8a8a0]); for (let i = 0; i < 3; i++) B(g, 0.25, 0.08, 0.252, -len / 2 + 0.3 + i * (len - 0.6) / 2, 0.68, 0, flat(0xc8a020), { cast: false }); return g; }
export function utilityPole(h = 8) { const g = new THREE.Group(); CYL(g, 0.13, 0.16, h, 0, h / 2, 0, ['woodDark', 0x6a5a48], 7); B(g, 1.8, 0.12, 0.12, 0, h - 0.6, 0, ['woodDark', 0x6a5a48]); for (const x of [-0.75, 0, 0.75]) CYL(g, 0.05, 0.05, 0.14, x, h - 0.48, 0, flat(0x88a0a8), 6); B(g, 0.3, 0.45, 0.3, 0.25, h - 1.5, 0, ['metalDark', 0x5a5e58]); return g; }
export function wire(a, b, sag = 0.6, parent) { // a hanging cable between two points (chain of thin boxes)
  const n = 10, m = flat(0x111111); for (let i = 0; i < n; i++) { const t0 = i / n, t1 = (i + 1) / n; const p0 = a.clone().lerp(b, t0), p1 = a.clone().lerp(b, t1); p0.y -= Math.sin(t0 * Math.PI) * sag; p1.y -= Math.sin(t1 * Math.PI) * sag;
    const len = p0.distanceTo(p1); const s = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.02, len), m); s.position.copy(p0).lerp(p1, 0.5); s.lookAt(p1); parent.add(s); } }
export function roadSign(lines, o = {}) { const g = new THREE.Group(); B(g, 0.07, o.h ?? 2.2, 0.07, 0, (o.h ?? 2.2) / 2, 0, ['metalDark', 0x777]); const s = P.signPlate(lines, o.w ?? 0.8, o.hh ?? 0.6, { bg: o.bg ?? '#e8e4d0', fg: o.fg ?? '#101010', size: o.size ?? 18, pw: 192, border: o.border ?? '#101010' }); s.position.set(0, (o.h ?? 2.2) - (o.hh ?? 0.6) / 2, 0.05); if (o.tilt) g.rotation.z = o.tilt; g.add(s); return g; }
export function guardBooth() { // small sentry hut, door toward +z, window toward -x / +x
  const g = new THREE.Group(); const w = ['concrete', 0xb8b4a0], H = 2.4;
  B(g, 1.96, 0.12, 1.96, 0, 0.06, 0, ['concreteDark', 0x888]); B(g, 2.1, 0.12, 2.1, 0, H + 0.06, 0, ['metalDark', 0x5a5e58]);
  B(g, 1.7, H, 0.1, 0, H / 2, -0.9, w); // back, between the side walls
  for (const s of [-1, 1]) { B(g, 0.1, 1.0, 1.9, s * 0.9, 0.5, 0, w); B(g, 0.1, 0.4, 1.9, s * 0.9, H - 0.2, 0, w); for (const z of [-0.85, 0, 0.85]) B(g, 0.1, 1.0, 0.1, s * 0.9, 1.5, z, w); B(g, 0.04, 0.95, 1.7, s * 0.9, 1.5, 0, flat(0x2a3434)); }
  B(g, 0.5, H, 0.1, -0.6, H / 2, 0.9, w); B(g, 0.5, H, 0.1, 0.6, H / 2, 0.9, w); B(g, 0.7, 0.4, 0.1, 0, H - 0.2, 0.9, w);
  B(g, 1.2, 0.05, 0.5, 0, 0.9, -0.62, ['woodDark', 0x8a7a60]); B(g, 0.4, 0.25, 0.3, -0.2, 1.05, -0.65, ['plastic', 0x8a8470]);
  const sg = P.signPlate(['GATE 1', 'CHECKPOINT'], 0.7, 0.25, { bg: '#d8d0b0', size: 14, pw: 128 }); sg.position.set(0, 2.1, 0.96); g.add(sg);
  return g;
}
export function pickupTruck() { // abandoned 1970s pickup, length along z (front -z), flat tyres
  const g = new THREE.Group(); const p = ['metal', 0x5a6a7a], d = ['metalDark', 0x3a3e40];
  B(g, 1.9, 0.5, 1.4, 0, 0.75, -1.65, p); B(g, 1.9, 0.08, 0.15, 0, 0.6, -2.4, ['metal', 0xa8a8a0]); B(g, 1.9, 0.95, 1.4, 0, 1.0, -0.3, p); B(g, 1.8, 0.45, 1.3, 0, 1.7, -0.25, flat(0x1a2224));
  B(g, 1.9, 0.08, 1.35, 0, 1.95, -0.25, p); B(g, 1.9, 0.12, 2.0, 0, 0.6, 1.4, p); for (const s of [-1, 1]) B(g, 0.08, 0.5, 2.0, s * 0.91, 0.9, 1.4, p); B(g, 1.9, 0.5, 0.08, 0, 0.9, 2.38, p);
  for (const [x, z] of [[-0.85, -1.6], [0.85, -1.6], [-0.85, 1.5], [0.85, 1.5]]) { CYL(g, 0.36, 0.36, 0.25, x, 0.3, z, flat(0x141414), 10, { rz: Math.PI / 2 }); CYL(g, 0.18, 0.18, 0.26, x, 0.3, z, d, 8, { rz: Math.PI / 2 }); }
  B(g, 0.4, 0.1, 0.02, -0.55, 0.85, -2.36, glow(0x2a2a20, 0.2)); B(g, 0.4, 0.1, 0.02, 0.55, 0.85, -2.36, glow(0x2a2a20, 0.2));
  B(g, 1.6, 0.06, 1.7, 0, 0.71, 1.4, ['rust', 0x6a5040]); B(g, 0.5, 0.3, 0.6, 0.3, 0.9, 1.6, ['paper', 0x8a7a5a], { ry: 0.3 }); // leaves and a sodden box in the bed
  g.rotation.z = 0.03; return g;
}
function rackEquip__raw(h = 2.0, seed = 1) { // equipment rack with knobs, meters and a few lit LEDs, front +z
  const g = new THREE.Group(); const r = rng(seed); B(g, 0.6, h, 0.6, 0, h / 2, 0, ['metalDark', 0x4a504a]);
  let y = 0.2; while (y < h - 0.2) { const uh = 0.12 + Math.floor(r() * 3) * 0.1; B(g, 0.54, uh - 0.01, 0.02, 0, y + uh / 2, 0.305, ['metalDark', [0x6a6e68, 0x5a5e5a, 0x7a7a70][Math.floor(r() * 3)]], { cast: false });
    for (let k = 0; k < 3; k++) if (r() < 0.6) CYL(g, 0.02, 0.02, 0.02, -0.18 + k * 0.12, y + uh / 2, 0.32, flat(0x222), 6, { rx: Math.PI / 2, cast: false });
    if (r() < 0.4) B(g, 0.1, 0.05, 0.01, 0.17, y + uh / 2, 0.318, flat(0xd8d0a0), { cast: false });
    if (r() < 0.5) B(g, 0.02, 0.02, 0.01, 0.22, y + uh / 2 + 0.02, 0.32, glow([0x30ff60, 0xff3020, 0xffb020][Math.floor(r() * 3)], 1), { cast: false }); y += uh; }
  return g;
}
function reelDeck__raw() { // reel-to-reel tape machine on a stand, front +z
  const g = new THREE.Group(); B(g, 0.6, 0.75, 0.5, 0, 0.375, 0, ['metalDark', 0x4a4e4a]); B(g, 0.6, 0.6, 0.25, 0, 1.05, -0.05, ['metal', 0x9a9a90], { rx: -0.2 });
  for (const x of [-0.15, 0.15]) { CYL(g, 0.12, 0.12, 0.02, x, 1.12, 0.06, flat(0x2a2a28), 12, { rx: Math.PI / 2 - 0.2 }); CYL(g, 0.03, 0.03, 0.03, x, 1.12, 0.075, 'metal', 6, { rx: Math.PI / 2 - 0.2 }); }
  for (let i = 0; i < 4; i++) B(g, 0.05, 0.03, 0.03, -0.15 + i * 0.1, 0.84, 0.1, flat(0x222), { cast: false }); return g;
}
export function scope() { const g = new THREE.Group(); B(g, 0.4, 0.28, 0.4, 0, 0.14, 0, ['plastic', 0x8a8a7a]); B(g, 0.18, 0.14, 0.01, -0.06, 0.16, 0.205, glow(0x30a050, 0.7), { cast: false }); for (let i = 0; i < 3; i++) CYL(g, 0.018, 0.018, 0.02, 0.12, 0.08 + i * 0.06, 0.21, flat(0x222), 6, { rx: Math.PI / 2, cast: false }); return g; }
function ivStand__raw() { const g = new THREE.Group(); CYL(g, 0.012, 0.012, 1.8, 0, 0.9, 0, 'metal', 5); for (let i = 0; i < 2; i++) B(g, 0.3, 0.02, 0.02, 0, 0.05 + i * 0.004, 0, 'metal', { ry: i * Math.PI / 2 + 0.3 }); B(g, 0.3, 0.012, 0.012, 0, 1.78, 0, 'metal'); B(g, 0.09, 0.14, 0.03, 0.12, 1.66, 0, flat(0xc8d8d0), { cast: false }); B(g, 0.004, 0.6, 0.004, 0.12, 1.3, 0, flat(0xd0d8d0), { cast: false }); return g; }
function privacyScreen__raw(len = 1.6) { const g = new THREE.Group(); const n = 3, w = len / n; for (let i = 0; i < n; i++) { const x = -len / 2 + w / 2 + i * w, ry = (i % 2 ? 0.25 : -0.25); B(g, w - 0.04, 1.3, 0.01, x, 0.95, 0, ['fabric', 0xc8d0c0], { ry, cast: false }); B(g, w, 0.03, 0.03, x, 1.6, 0, 'metal', { ry }); B(g, w, 0.03, 0.03, x, 0.3, 0, 'metal', { ry }); } for (let i = 0; i <= n; i++) B(g, 0.03, 1.6, 0.03, -len / 2 + i * w, 0.8, 0, 'metal'); return g; }
function medCabinet__raw() { // wall-hung cabinet: hollow steel box, two glass shelves with bottles, a glass door; front +z
  const g = new THREE.Group(); const m = ['metal', 0xd8dcd4], w = 0.7, h = 0.8, d = 0.22, t = 0.015;
  B(g, w - 2 * t, h, t, 0, 0, -d / 2 + t / 2, m); for (const s of [-1, 1]) B(g, t, h, d, s * (w / 2 - t / 2), 0, 0, m); for (const s of [-1, 1]) B(g, w - 2 * t, t, d - t, 0, s * (h / 2 - t / 2), t / 2, m);
  const r = rng(21); for (const y of [-0.13, 0.13]) { B(g, w - 2 * t, 0.008, d - t - 0.02, 0, y - 0.1, 0, flat(0xc8ccc4), { cast: false }); for (let i = 0; i < 6; i++) if (r() < 0.8) { const hh = 0.1 + r() * 0.05; CYL(g, 0.024, 0.024, hh, -0.25 + i * 0.1, y - 0.096 + hh / 2, -0.01, flat([0x8a5a2a, 0xe0e0d8, 0x4a6a8a][i % 3]), 6, { cast: false }); } }
  const lw = w - 0.02, lh = h - 0.02, pv = new THREE.Group(); pv.position.set(-lw / 2, -lh / 2, d / 2); g.add(pv);
  B(pv, lw - 0.024, lh - 0.024, 0.004, lw / 2, lh / 2, 0.005, flat(0x6a8a86, { transparent: true, opacity: 0.25 }), { cast: false }); for (const [fw, fh, fx, fy] of [[lw, 0.02, lw / 2, 0.01], [lw, 0.02, lw / 2, lh - 0.01], [0.02, lh, 0.01, lh / 2], [0.02, lh, lw - 0.01, lh / 2]]) B(pv, fw, fh, 0.012, fx, fy, 0.006, m, { cast: false });
  B(pv, 0.02, 0.1, 0.02, lw - 0.05, lh / 2, 0.022, 'metal', { cast: false }); pv.userData.hinge = { side: 1, w: lw, h: lh, metal: true, y0: lh / 2, handleY: lh / 2, max: 1.7 };
  return g;
}
export function bedsideTable() { // hospital night stand: hollow carcass, an open shelf and a real drawer (g.userData.drawers)
  const g = new THREE.Group(); const m = ['metal', 0xc8ccc4], dark = ['metalDark', 0x6a6e68];
  for (const sx of [-1, 1]) B(g, 0.02, 0.7, 0.4, sx * 0.215, 0.35, 0, m); B(g, 0.45, 0.02, 0.4, 0, 0.71, 0, m); B(g, 0.41, 0.02, 0.38, 0, 0.06, 0, m); B(g, 0.41, 0.64, 0.02, 0, 0.38, -0.19, dark);
  B(g, 0.41, 0.02, 0.38, 0, 0.42, 0, m); B(g, 0.41, 0.05, 0.02, 0, 0.035, 0.19, m);
  const dr = P.drawerBox(0.4, 0.2, 0.34, ['metal', 0xb8bcb4], dark, { label: false }); dr.position.set(0, 0.56, 0.2); g.add(dr); g.userData.drawers = [dr];
  CYL(g, 0.03, 0.03, 0.12, 0.1, 0.78, 0, flat(0xe8e8e0), 6); B(g, 0.14, 0.004, 0.1, -0.08, 0.722, 0.05, flat(0xd8d0b8), { ry: 0.3, cast: false });
  B(g, 0.2, 0.04, 0.25, 0.0, 0.451, -0.02, ['fabric', 0xd8d8cc], { cast: false }); // folded towel on the shelf
  return g;
}
function oxygenTank__raw() { const g = new THREE.Group(); B(g, 0.35, 0.05, 0.35, 0, 0.06, 0, 'metalDark'); for (const [x, z] of [[-0.14, -0.14], [0.14, -0.14], [-0.14, 0.14], [0.14, 0.14]]) CYL(g, 0.03, 0.03, 0.03, x, 0.02, z, 'black', 6); const t = gasCylinder(0x3a7a4a); t.position.y = 0.08; t.scale.set(0.85, 0.8, 0.85); g.add(t); return g; }
function sink__raw(mirrorCovered = null) { // wall basin, front +z
  // basin: a body under a rim, with a real bowl (the grey bottom is visible inside the rim)
  const g = new THREE.Group(), wm = ['white', 0xe0e0d8]; B(g, 0.55, 0.12, 0.42, 0, 0.79, 0, wm);
  B(g, 0.55, 0.06, 0.03, 0, 0.88, 0.195, wm); B(g, 0.55, 0.06, 0.07, 0, 0.88, -0.175, wm); for (const sx of [-1, 1]) B(g, 0.05, 0.06, 0.32, sx * 0.25, 0.88, 0.02, wm);
  B(g, 0.45, 0.004, 0.32, 0, 0.852, 0.02, flat(0x8a908a), { cast: false }); CYL(g, 0.05, 0.06, 0.73, 0, 0.365, -0.1, ['white', 0xd8d8d0], 6); // pedestal down to the floor
  B(g, 0.03, 0.12, 0.03, 0, 0.97, -0.16, 'metal'); B(g, 0.03, 0.02, 0.1, 0, 1.03, -0.11, 'metal');
  if (mirrorCovered !== null) { const m = P.mirror(0.5, 0.65, mirrorCovered); m.position.set(0, 1.55, -0.19); g.add(m); }
  return g;
}
function cardCatalog__raw(cols = 6, rows = 6) { // library card catalogue: many small labelled drawers that pull out, front +z
  const g = new THREE.Group(), cw = 0.16, rh = 0.12, w = cols * cw + 0.06, h = rows * rh + 0.06, D = 0.5, y0 = 0.55, wm = ['wood', 0x8a6a48];
  B(g, w, y0, D, 0, y0 / 2, 0, ['woodDark', 0x6a5038]);
  B(g, w - 0.06, h - 0.06, 0.012, 0, y0 + h / 2, -D / 2 + 0.006, ['woodDark', 0x2e2218]); for (const s of [-1, 1]) B(g, 0.03, h, D, s * (w / 2 - 0.015), y0 + h / 2, 0, wm);
  B(g, w - 0.06, 0.03, D, 0, y0 + h - 0.015, 0, wm); B(g, w - 0.06, 0.03, D, 0, y0 + 0.015, 0, wm);
  for (let r = 1; r < rows; r++) B(g, w - 0.06, 0.01, D - 0.012, 0, y0 + 0.03 + r * rh, 0.006, ['woodDark', 0x4a3626], { cast: false });
  for (let c = 1; c < cols; c++) B(g, 0.01, h - 0.06, D - 0.016, -w / 2 + 0.03 + c * cw, y0 + h / 2, 0.004, ['woodDark', 0x4a3626], { cast: false });
  // one drawer, merged per material, drawn once per cell
  const Dt = D - 0.07, tpl = new THREE.Group();
  B(tpl, 0.146, 0.106, 0.02, 0, 0, 0.01, ['wood', 0x9a7a58]); B(tpl, 0.05, 0.016, 0.016, 0, -0.026, 0.028, 'metal'); B(tpl, 0.062, 0.03, 0.003, 0, 0.018, 0.0215, flat(0xe0d8c0));
  B(tpl, 0.126, 0.008, Dt, 0, -0.048, -Dt / 2, ['woodDark', 0x3a2a1c]); for (const sx of [-1, 1]) B(tpl, 0.006, 0.07, Dt, sx * 0.06, -0.009, -Dt / 2, ['woodDark', 0x3a2a1c]); B(tpl, 0.114, 0.07, 0.006, 0, -0.009, -Dt + 0.003, ['woodDark', 0x3a2a1c]);
  B(tpl, 0.112, 0.074, 0.3, 0, -0.044 + 0.037 + 0.001, -0.2, ['paper', 0xe4dcc8]); for (const z of [-0.09, -0.2, -0.3]) B(tpl, 0.112, 0.088, 0.003, 0, -0.044 + 0.044 + 0.001, z, ['paper', 0xb8a880]);
  const parts = new Map(); tpl.updateMatrixWorld(true);
  tpl.traverse((m) => { if (!m.isMesh) return; const k = m.material.uuid; if (!parts.has(k)) parts.set(k, { mat: m.material, geos: [] }); const ge = m.geometry.index ? m.geometry.toNonIndexed() : m.geometry.clone(); for (const n of Object.keys(ge.attributes)) if (n !== 'position' && n !== 'normal' && n !== 'uv') ge.deleteAttribute(n); ge.applyMatrix4(m.matrixWorld); parts.get(k).geos.push(ge); });
  const N = cols * rows, ims = [];
  for (const { mat: mt, geos } of parts.values()) { const im = new THREE.InstancedMesh(mergeGeometries(geos, false), mt, N); im.castShadow = false; im.receiveShadow = true; im.userData.noBake = true; g.add(im); ims.push(im); }
  const M = new THREE.Matrix4(), inv = new THREE.Matrix4();
  for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
    const i = r * cols + c, px = new THREE.Object3D(); px.position.set(-w / 2 + 0.03 + (c + 0.5) * cw, y0 + 0.03 + (r + 0.5) * rh, D / 2); g.add(px);
    Object.assign(px.userData, { isDrawer: true, front: [0.146, 0.106], depth: Dt, dist: 0.3 });
    px.userData.onMove = () => { px.updateMatrixWorld(true); g.updateMatrixWorld(); M.multiplyMatrices(inv.copy(g.matrixWorld).invert(), px.matrixWorld); for (const im of ims) { im.setMatrixAt(i, M); im.instanceMatrix.needsUpdate = true; } };
    px.updateMatrix(); for (const im of ims) im.setMatrixAt(i, px.matrix);
  }
  for (const im of ims) { im.computeBoundingSphere(); im.boundingSphere.radius += 0.4; }
  return g;
}
function microfiche__raw() { const g = new THREE.Group(); B(g, 0.5, 0.15, 0.45, 0, 0.075, 0, ['plastic', 0xa8a088]); B(g, 0.45, 0.4, 0.3, 0, 0.35, -0.05, ['plastic', 0xb0a890], { rx: -0.1 }); B(g, 0.36, 0.28, 0.01, 0, 0.37, 0.105, flat(0x2a3430), { rx: -0.1, cast: false }); return g; }
export function deskLamp() { return P.lampDesk(); }
export function paperPile(n = 6, seed = 2) { const g = new THREE.Group(); const r = rng(seed); for (let i = 0; i < n; i++) B(g, 0.22, 0.02, 0.3, (r() - 0.5) * 0.05, 0.01 + i * 0.02, (r() - 0.5) * 0.05, ['paper', [0xd8d0b8, 0xc8c0a0, 0xe0d8c0][i % 3]], { ry: (r() - 0.5) * 0.4, cast: false }); return g; }
export function scatteredFolders(n = 6, seed = 4, spread = 0.8) { // folders that overlap lie on top of each other, never in one plane
  const g = new THREE.Group(); const r = rng(seed), laid = [];
  const corners = (x, z, a) => { const c = Math.cos(a), s = Math.sin(a); return [[-0.11, -0.15], [0.11, -0.15], [0.11, 0.15], [-0.11, 0.15]].map(([u, v]) => [x + u * c + v * s, z - u * s + v * c]); };
  const sep = (P, Q) => { for (const T of [P, Q]) for (let i = 0; i < 4; i++) { const a = T[i], b = T[(i + 1) % 4], nx = b[1] - a[1], nz = a[0] - b[0]; let p0 = 1e9, p1 = -1e9, q0 = 1e9, q1 = -1e9; for (const p of P) { const d = p[0] * nx + p[1] * nz; p0 = Math.min(p0, d); p1 = Math.max(p1, d); } for (const q of Q) { const d = q[0] * nx + q[1] * nz; q0 = Math.min(q0, d); q1 = Math.max(q1, d); } if (p1 <= q0 || q1 <= p0) return true; } return false; };
  for (let i = 0; i < n; i++) { const x = (r() - 0.5) * spread, z = (r() - 0.5) * spread, a = r() * TAU, c = corners(x, z, a); let y = 0; for (const q of laid) if (!sep(c, q.c)) y = Math.max(y, q.top);
    B(g, 0.22, 0.012, 0.3, x, y + 0.006, z, ['paper', [0xb8a878, 0xd8d0b8, 0xc8b888][i % 3]], { ry: a, cast: false }); laid.push({ c, top: y + 0.012 }); }
  return g; }
export function armchair(color = 0x6a4a38) { const g = new THREE.Group(); const m = ['fabric', color]; B(g, 0.8, 0.4, 0.8, 0, 0.2, 0, m); B(g, 0.8, 0.45, 0.18, 0, 0.625, -0.31, m); for (const s of [-1, 1]) B(g, 0.15, 0.24, 0.62, s * 0.325, 0.52, 0.09, m); B(g, 0.5, 0.08, 0.55, 0, 0.44, 0.065, ['fabric', color + 0x080604]); return g; }
export function wallBox(w = 0.4, h = 0.5, d = 0.18, color = 0x7a8078) { const g = new THREE.Group(); B(g, w, h, d, 0, 0, 0, ['metalDark', color]); B(g, w - 0.04, 0.01, 0.01, 0, h * 0.3, d / 2 + 0.003, 'black', { cast: false }); B(g, 0.04, 0.06, 0.02, w / 2 - 0.06, 0, d / 2 + 0.01, 'metal', { cast: false }); const t = labelTex(['!'], { w: 16, h: 16, bg: '#e0c020', fg: '#000', size: 12 }); LB(g, 0.07, 0.07, 0.004, 0, h * 0.2, d / 2 + 0.004, labelMat(t), { cast: false }); return g; }
function wallFountain__raw() { const g = new THREE.Group(); B(g, 0.45, 0.3, 0.32, 0, 0, 0, ['metal', 0xb8bcb4]); B(g, 0.35, 0.03, 0.22, 0, 0.14, 0.03, flat(0x6a706a), { cast: false }); B(g, 0.04, 0.05, 0.04, 0, 0.18, -0.05, 'metal'); B(g, 0.06, 0.04, 0.04, 0.17, 0.06, 0.17, flat(0xa8a8a0)); return g; }
function lockerBank__raw(n = 4, color = 0x7a8a7a, seed = 3) { const g = new THREE.Group(), r = rng(seed); for (let i = 0; i < n; i++) { const l = P.locker({ color: i % 2 ? color : color + 0x040404 }); l.group.position.x = -(n - 1) * 0.24 + i * 0.48; g.add(l.group);
    l.door.userData.hinge = { side: 1, w: l.w, h: l.h, metal: true, y0: l.h / 2, handleY: 1.0, max: 1.6, ajar: i === 1 ? 0.28 : 0 };
    const k = r(), lg = l.group; if (k < 0.35) { B(lg, 0.34, 0.72, 0.05, 0, 1.17 - 0.38, -0.12, ['fabric', [0x3a4a5a, 0x5a4a3a, 0x2a3a2a][i % 3]], { cast: false }); B(lg, 0.06, 0.06, 0.02, 0, 1.16, -0.2, 'metal', { cast: false }); }
    if (k > 0.25 && k < 0.8) for (const sx of [-0.08, 0.06]) B(lg, 0.09, 0.14, 0.24, sx, 0.035 + 0.07 + 0.001, 0.0, flat(0x2a2420), { cast: false });
    if (r() < 0.6) B(lg, 0.26, 0.1, 0.18, 0, 1.21 + 0.05 + 0.001, -0.05, [r() < 0.5 ? 'paper' : 'plastic', r() < 0.5 ? 0xa88a5a : 0x8a2a20], { cast: false });
  } return g; }
export function flagStand() { const g = new THREE.Group(); CYL(g, 0.18, 0.2, 0.08, 0, 0.04, 0, 'metalDark', 8); CYL(g, 0.015, 0.015, 2.1, 0, 1.1, 0, 'metal', 5); CYL(g, 0.04, 0.04, 0.06, 0, 2.18, 0, flat(0xc8a030), 6);
  const c = document.createElement('canvas'); c.width = 38; c.height = 20; const x = c.getContext('2d'); for (let i = 0; i < 7; i++) { x.fillStyle = i % 2 ? '#e8e4dc' : '#a8282a'; x.fillRect(0, i * 20 / 7, 38, 20 / 7 + 1); } x.fillStyle = '#2a3a6a'; x.fillRect(0, 0, 16, 11);
  const t = new THREE.CanvasTexture(c); t.magFilter = THREE.NearestFilter; t.colorSpace = THREE.SRGBColorSpace; const fm = new THREE.MeshLambertMaterial({ map: t, side: THREE.DoubleSide });
  const fl = new THREE.Mesh(new THREE.PlaneGeometry(0.7, 0.42, 4, 1), fm); const pos = fl.geometry.attributes.position; for (let i = 0; i < pos.count; i++) { const px = pos.getX(i); pos.setZ(i, Math.sin((px + 0.35) * 6) * 0.04); pos.setY(i, pos.getY(i) - (px + 0.35) * 0.35); } fl.position.set(0.36, 1.7, 0); fl.rotation.z = -0.1; g.add(fl);
  return g;
}

// ============================ placement helpers ============================
function kit(a) {
  const fx = new THREE.Group(); fx.name = 'furnish'; a.group.add(fx);
  const put = (obj, x, z, ry = 0, y = 0) => { obj.position.set(x, y, z); obj.rotation.y = ry; fx.add(obj); return obj; };
  // footprint w (along local x) × d (along local z), rotated by ry (multiples of 90° only)
  const col = (x, z, w, d, h, ry = 0, occ = 0.3) => { const q = Math.round(ry / (Math.PI / 2)) % 2 !== 0; const W = q ? d : w, D = q ? w : d; a.addCol(x - W / 2, 0, z - D / 2, x + W / 2, h, z + D / 2, { occ, view: h > 1.2, tag: 'furnish' }); };
  const wall = (obj, x, y, z, ry) => put(obj, x, z, ry, y); // wall pieces: caller passes the face position
  const colBox = (obj, occ = 0.3) => { obj.updateWorldMatrix(true, false); const b = new THREE.Box3().setFromObject(obj), q = a.origin; a.addCol(b.min.x - q.x, 0, b.min.z - q.z, b.max.x - q.x, b.max.y - q.y, b.max.z - q.z, { occ, view: b.max.y - q.y > 1.2, tag: 'furnish' }); };
  // a filing cabinet whose drawers open (kept out of the merged group so the drawers can move)
  const cabinet = (x, z, ry, n = 3, color = 0x8f9a8a) => { const c = P.cabinet({ n, color }); c.group.position.set(x, 0, z); c.group.rotation.y = ry; fx.add(c.group); liven(a, c.group); col(x, z, 0.5, 0.6, c.h, ry, 0.4); return c; };
  return { fx, put, col, wall, cabinet, colBox, done: () => { liven(a, fx); bakeLive(a); if (!/[?&]nobake/.test(location.search)) a.bakeGroup(fx); } }; // ?nobake keeps pieces separate for tools/e2e/floating.mjs
}

// ============================ the surface ============================
export function furnishGround(G, a) { if (/[?&]nofurnish/.test(location.search)) return;
  const { fx, put, col, wall, done } = kit(a);
  // ---- yard ----
  put(guardBooth(), -6, -11.2, 0); col(-6, -11.2, 2.0, 2.0, 2.5);
  put(jersey(2.2), 7.2, -10.3, 0.1); col(7.2, -10.3, 2.3, 0.7, 0.8); put(jersey(2.2), -9.3, -10.4, -0.08); col(-9.3, -10.4, 2.3, 0.7, 0.8);
  put(pickupTruck(), 9.6, -19.6, 0.12); col(9.6, -19.6, 2.1, 5.0, 2.0);
  put(dumpster(), 6.6, -30.55, 0); col(6.6, -30.55, 1.9, 1.2, 1.3);
  put(generator(), -11.2, -30.4, 0.3); col(-11.2, -30.4, 1.6, 1.0, 1.2);
  { const p = put(new THREE.Group(), -9.2, -13.4, 0.4); for (let i = 0; i < 4; i++) { const q = pallet(); q.position.y = i * 0.16; q.rotation.y = (i % 2) * 0.12; p.add(q); } col(-9.2, -13.4, 1.4, 1.4, 0.7); }
  put(cableReel(), 5.4, -12.2, 0.6); col(5.4, -12.2, 1.2, 1.2, 1.1);
  put(tirePile(3), 10.7, -27.6, 0); col(10.7, -27.6, 0.8, 0.8, 0.7); { const t = tirePile(1); t.rotation.z = 1.3; put(t, 11.2, -26.6, 0.4, 0.3); }
  put(cone(), 2.8, -13, 0); put(cone(true), 2.6, -17.6, 0.8); put(cone(), -2.85, -24.4, 0); put(cone(), 2.9, -27.2, 0);
  put(sandbags(1.3), -1.6, -30.95, 0); col(-1.6, -30.95, 1.4, 0.4, 0.5);
  put(barrel(0x5a6a7a), 10.9, -12.4, 0); put(barrel(0x8a5a3a, true), 11.0, -13.6, 0.6); col(10.9, -13.0, 0.8, 1.8, 0.9);
  put(crate(0.8, 3), -11.0, -25.6, 0.2); put(crate(0.6, 4), -11.4, -24.8, 0.6); col(-11.1, -25.2, 1.0, 1.6, 0.8);
  { const lp = new THREE.Group(); B(lp, 0.14, 5.5, 0.14, 0, 2.75, 0, ['metalDark', 0x666a64]); B(lp, 0.9, 0.1, 0.1, 0.4, 5.45, 0, ['metalDark', 0x666a64]); B(lp, 0.4, 0.14, 0.25, 0.8, 5.35, 0, ['metalDark', 0x555]); B(lp, 0.3, 0.04, 0.18, 0.8, 5.27, 0, flat(0x2a2a22)); put(lp, -11.7, -21.0, 0.2); col(-11.7, -21.0, 0.3, 0.3, 5); }
  // signs on the fence and along the road
  { const s1 = P.signPlate(['DANGER', 'HIGH VOLTAGE'], 0.55, 0.4, { bg: '#e8e0c8', fg: '#a01810', size: 15, pw: 128, border: '#a01810' }); put(s1, -8.2, -8.95, 0, 1.25); }
  { const s2 = P.signPlate(['U.S. GOVERNMENT', 'PROPERTY', 'NO TRESPASSING'], 0.6, 0.45, { bg: '#e8e4d0', size: 13, pw: 128 }); put(s2, 8.6, -8.95, 0, 1.3); }
  put(roadSign(['SPEED', 'LIMIT', '10'], { w: 0.5, hh: 0.7, size: 16 }), 3.95, 4.5, -0.15); a.addCol(3.9, 0, 4.45, 4.0, 2.2, 4.55, { occ: 0 });
  put(roadSign(['STATION 09', 'GATE AHEAD', 'STOP — ID REQUIRED'], { w: 0.95, hh: 0.6, size: 12, tilt: 0.06 }), -3.95, 9.5, 0.2); a.addCol(-4.0, 0, 9.45, -3.9, 2.2, 9.55, { occ: 0 });
  // utility poles and wires from the road to the building
  { const poles = [[-6.8, 11], [-6.8, -1.5], [-12.0, -16]]; const tops = []; for (const [x, z] of poles) { put(utilityPole(8), x, z, 0.3); tops.push(new THREE.Vector3(x, 7.45, z)); }
    tops.push(new THREE.Vector3(-12.6, 4.9, -31.8)); for (let i = 0; i < tops.length - 1; i++) for (const dx of [-0.7, 0.7]) wire(tops[i].clone().add(new THREE.Vector3(dx, 0, 0)), tops[i + 1].clone().add(new THREE.Vector3(dx * (i === tops.length - 2 ? 0.2 : 1), 0, 0)), 0.7, fx);
    a.addCol(-12.15, 0, -16.15, -11.85, 8, -15.85, { occ: 0 }); }
  // ---- the forest floor: undergrowth, rocks, fallen trunks, stumps, dead trees (instanced) ----
  {
    const ok = (x, z) => !((Math.abs(x) < 5.4 && z > -10) || (Math.abs(x) < 13.2 && z < -8.5 && z > -33) || (Math.abs(x) < 14.6 && z < -31 && z > -62));
    const r = rng(4242); const pick = (n, near) => { const out = []; let guard = 0; while (out.length < n && guard++ < n * 40) { const x = (r() - 0.5) * (near ? 34 : 110), z = near ? -36 + r() * 56 : -75 + r() * 100; if (ok(x, z)) out.push([x, z]); } return out; };
    const inst = (geo, m, list, f) => { const im = new THREE.InstancedMesh(geo, m, list.length); const M = new THREE.Matrix4(), q = new THREE.Quaternion(), s = new THREE.Vector3(), p = new THREE.Vector3();
      list.forEach(([x, z], i) => { const o = f(x, z, i); p.set(x, o.y, z); q.setFromEuler(new THREE.Euler(o.rx ?? 0, o.ry ?? r() * TAU, o.rz ?? 0)); s.set(o.sx, o.sy, o.sz); M.compose(p, q, s); im.setMatrixAt(i, M); });
      im.frustumCulled = false; im.receiveShadow = true; a.group.add(im); return im; };
    const bushG = new THREE.IcosahedronGeometry(1, 0); bushG.translate(0, 0.6, 0);
    inst(bushG, mat('foliage', { color: 0x6a7a58 }), [...pick(150, true), ...pick(170, false)], () => { const k = 0.5 + r() * 0.8; return { y: -0.15, sx: k * (1 + r() * 0.5), sy: k * 0.7, sz: k * (1 + r() * 0.5) }; });
    inst(new THREE.DodecahedronGeometry(0.5, 0), mat('concrete', { color: 0x7a7a72 }), [...pick(40, true), ...pick(50, false)], () => { const k = 0.3 + r() * 1.0; return { y: k * 0.15, sx: k * 1.3, sy: k * 0.6, sz: k, rx: r() * 0.3 }; });
    inst(new THREE.CylinderGeometry(0.22, 0.28, 1, 7), mat('bark', { color: 0x8a7a68 }), [...pick(12, true), ...pick(16, false)], () => { const L = 3 + r() * 4; return { y: 0.22, sx: 1, sy: L, sz: 1, rz: Math.PI / 2, ry: r() * TAU }; });
    inst(new THREE.CylinderGeometry(0.26, 0.34, 0.5, 7), mat('bark', { color: 0x9a8a74 }), [...pick(14, true), ...pick(20, false)], () => ({ y: 0.2, sx: 1, sy: 0.6 + r() * 0.6, sz: 1 }));
    const deadG = new THREE.CylinderGeometry(0.1, 0.24, 7, 6); deadG.translate(0, 3.5, 0); inst(deadG, mat('bark', { color: 0x6a6258 }), pick(14, true), () => ({ y: 0, sx: 1, sy: 0.7 + r() * 0.5, sz: 1, rx: (r() - 0.5) * 0.2, rz: (r() - 0.5) * 0.2 }));
    const brG = new THREE.CylinderGeometry(0.03, 0.07, 1.6, 4); brG.translate(0, 0.8, 0); inst(brG, mat('bark', { color: 0x5a544a }), pick(40, true), () => ({ y: 0.05, sx: 1, sy: 0.6 + r(), sz: 1, rx: 1.2 + r() * 0.3 })); // fallen branches
  }

  // ---- the guard lobby ----
  put(vending(), 13.18, -34.2, -Math.PI / 2); col(13.18, -34.2, 0.9, 0.8, 1.85, -Math.PI / 2, 0.6);
  put(waterCooler(), 13.42, -35.55, -Math.PI / 2); col(13.42, -35.55, 0.34, 0.34, 1.4);
  put(bench(1.9), 8.6, -32.6, Math.PI); col(8.6, -32.6, 1.9, 0.45, 0.9); put(bench(1.9), 11.0, -32.6, Math.PI); col(11.0, -32.6, 1.9, 0.45, 0.9);
  { const ct = P.table(0.9, 0.5, 0.42, ['woodDark', 0x7a6448]); put(ct, 9.8, -33.75, 0); col(9.8, -33.75, 0.9, 0.5, 0.45); put(scatteredFolders(3, 8, 0.4), 9.8, -33.75, 0, 0.42); put(ashtray(), 10.1, -33.7, 0, 0.42); }
  put(trashBin(), 6.95, -32.65); col(6.95, -32.65, 0.4, 0.4, 0.5);
  put(plant(), 4.45, -32.75); col(4.45, -32.75, 0.4, 0.4, 0.8); put(plant(), 12.95, -46.95); col(12.95, -46.95, 0.4, 0.4, 0.8);
  wall(noticeBoard(1.3, 0.8, 5), 9.8, 1.65, -32.37, Math.PI);
  wall(poster(['STATION 09', '', 'SITE PLAN', '', 'LEVELS 1 – 5', '', 'YOU ARE HERE ▲'], 1.2, 0.9, { pw: 128, size: 10, bg: '#d8d4c0' }), -4.6, 1.65, -47.63, 0);
  wall(framedPicture(0.6, 0.45, 0), 4.9, 1.7, -47.635, 0); wall(framedPicture(0.5, 0.38, 2), -1.3, 1.75, -47.635, 0);
  wall(poster(['SECURITY IS', 'EVERYONE\'S', 'BUSINESS', '', 'REPORT ALL', 'VISITORS'], 0.5, 0.7, { size: 9, bg: '#c8d0d8', fg: '#1a2a4a', border: '#1a2a4a' }), 5.9, 1.55, -32.37, Math.PI);
  put(lockerBank(4, 0x6a7a6e), -13.38, -35.3, Math.PI / 2); col(-13.38, -35.3, 1.9, 0.5, 1.9, Math.PI / 2, 0.6);
  wall(wallBox(0.45, 0.55, 0.1, 0x6a5a48), -13.6, 1.5, -37.8, Math.PI / 2); // key cabinet
  put(flagStand(), -13.0, -47.1, 0.5);
  put(mopBucket(), 0.4, -44.3, 0.5); put(wetFloorSign(), 1.3, -43.5, 0.7);
  put(fallenTile(3.2, 3), 4.6, -41.4);
  put(metalCabinet(0.9, 1.9, 0.45, 0x7a8478, 'tools'), 10.8, -47.38, 0); col(10.8, -47.38, 0.9, 0.45, 1.9);
  put(cart({ load: 'boxes', seed: 3 }), -9.4, -43.3, 0.3); col(-9.4, -43.3, 1.0, 0.6, 1.0);
  put(typewriter(), -6.3, -37.5, Math.PI, 1.1); put(mug(), -2.6, -37.42, 0, 1.1); put(ashtray(), -5.35, -32.62, 0, 0.77);
  put(paperPile(7, 6), 2.6, -46.9, 0.4); put(scatteredFolders(5, 9, 1.0), -3.2, -43.6);
  // ---- breaker room ----
  { const r1 = P.shelf(1.8, 2.0, 0.45, 4, { fill: 0.5, mat: ['metalDark', 0x6a6e66] }); put(r1, 4.62, -51.5, -Math.PI / 2); col(4.62, -51.5, 1.8, 0.45, 2.0, -Math.PI / 2, 0.5); }
  put(gasCylinder(0x6a6a62), 4.5, -53.5); put(gasCylinder(0x3a5a7a), 4.35, -53.95); col(4.45, -53.7, 0.5, 0.8, 1.5);
  put(toolbox(), -1.6, -54.5, 0.2, 0.8); put(cableCoil(), 3.0, -53.6); put(stepLadder(1.8, true), -2.78, -50.6, Math.PI / 2).rotation.z = 0.25;
  wall(wallBox(0.4, 0.5, 0.16), -2.8, 1.5, -52.3, Math.PI / 2); wall(wallBox(0.35, 0.45, 0.16, 0x8a8a7a), -2.8, 1.45, -53.1, Math.PI / 2);
  put(mopBucket(), -2.2, -49.1, 1.2);
  done();
}

// ============================ admin wing (Chapter II) ============================
export function furnishHall(G, a) {
  const { put, col, wall, cabinet, colBox, done } = kit(a);
  // gallery (east half, x -282..-262): equipment along the walls, theatre chairs facing the glass, cables to the chamber
  for (const [z, s] of [[-24.4, 1], [-25.1, 2], [-45.9, 3], [-46.6, 4]]) { put(rackEquip(2.0, s), -262.5, z, -Math.PI / 2); } col(-262.5, -24.75, 0.6, 1.3, 2.0, 0, 0.6); col(-262.5, -46.25, 0.6, 1.3, 2.0, 0, 0.6);
  for (const x of [-270.5, -276.5]) { put(metalCabinet(0.9, 1.9, 0.45, 0x6a706a), x, -22.4, Math.PI); col(x, -22.4, 0.9, 0.45, 1.9, Math.PI); }
  for (let i = 0; i < 4; i++) { const c = P.chair({ fallen: i === 2 ? 1.2 : 0 }); put(c, -278.2, -27.4 + i * 0.62, -Math.PI / 2); } col(-278.2, -26.47, 0.5, 2.5, 0.9);
  for (let i = 0; i < 4; i++) { const cb = P.pipe(9 + i, 'x', 0.03, ['black', 0x1a1a1a]); cb.position.set(-277.5 + i * 0.3, 0.035 + i * 0.002, -41.2 - i * 0.25); a.add(cb); } // cables from the glass toward the desks
  put(reelDeck(), -263.2, -33.2, -Math.PI / 2); col(-263.2, -33.2, 0.6, 0.5, 1.3);
  put(scope(), -268.4, -48.25, 0.2, 0.8); put(cableCoil(), -264.2, -28.6);
  { const m = P.crtMonitor({ s: 1.1 }); m.rotation.z = Math.PI / 2 - 0.2; put(m, -275.6, -24.8, 0.6, 0.25); } // a monitor knocked to the floor
  put(scatteredFolders(10, 51, 2.2), -270.0, -36.0); put(scatteredFolders(6, 52, 1.4), -266.0, -44.0);
  wall(poster(['HEARING', 'PROTECTION', 'REQUIRED', '', 'BEYOND', 'THIS POINT'], 0.55, 0.7, { size: 9, bg: '#2a60a8', fg: '#ffffff', border: '#ffffff' }), -262.13, 1.9, -33.0, -Math.PI / 2);
  wall(poster(['DANGER', '', 'ACOUSTIC FIELD', 'ACTIVE', '', 'DO NOT ENTER', 'THE CHAMBER'], 0.7, 0.8, { size: 10, bg: '#e0c830', fg: '#201800', border: '#201800', pw: 112 }), -281.83, 2.5, -30.5, -Math.PI / 2);
  { const ck = P.wallClock('23:47', { stopped: true }); ck.position.set(-262.17, 3.6, -35.2); ck.rotation.y = -Math.PI / 2; a.add(ck); }
  // control room (x -300..-262, z -104..-88): consoles along the walls; the floor between the doors and the panel stays clear
  for (const x of [-291.5, -288.5, -277.5, -274.5, -271.5]) { put(rackEquip(2.2, x | 0), x, -88.5, Math.PI); col(x, -88.5, 0.62, 0.62, 2.2, 0, 0.6); }
  for (const z of [-92.5, -95.5, -98.5]) { put(rackEquip(2.2, (z | 0) + 7), -299.5, z, Math.PI / 2); col(-299.5, z, 0.62, 0.62, 2.2, 0, 0.6); }
  for (const x of [-295.5, -292.5, -269.5, -266.5]) { const c = new THREE.Group(); B(c, 2.4, 0.9, 0.7, 0, 0.45, 0, ['metalDark', 0x5a605a]); B(c, 2.36, 0.4, 0.25, 0, 1.05, -0.2, ['metalDark', 0x50564f], { rx: 0.35 }); for (let i = 0; i < 8; i++) B(c, 0.08, 0.05, 0.02, -1.0 + i * 0.28, 1.06, -0.06, glow([0x30ff60, 0xffb020, 0xff3020][i % 3], 0.8), { cast: false, rx: 0.35 }); put(c, x, -103.4, 0); }
  col(-294, -103.4, 5.2, 0.8, 1.2); col(-268, -103.4, 5.2, 0.8, 1.2);
  wall(poster(['ACOUSTIC RECONSTRUCTION ARRAY', '', 'SCHEMATIC  —  REV. 4', '', '[ CHAMBER ] ═══ [ ARRAY ] ═══ [ STORE ]', '', '47 + 1 SUBJECTS'], 2.0, 1.2, { pw: 256, size: 11, bg: '#d0d4c8' }), -299.83, 2.4, -95.5, Math.PI / 2);
  { const ck = P.wallClock('23:47', { stopped: true }); ck.position.set(-281, 3.0, -88.17); ck.rotation.y = Math.PI; a.add(ck); }
  for (const [x, z, f] of [[-285.5, -97.5, 1.3], [-276.0, -93.0, 0.4]]) { const c = P.officeChair({ fallen: f }); put(c, x, z, f * 2); }
  put(scatteredFolders(12, 61, 3.0), -282.0, -93.5); put(paperPile(6, 62), -263.0, -100.5);
  done();
}

// ---- object scares (audio/objscares.js): every piece of furniture of these kinds is tagged with what it can do ----
export const vending = (...a) => tagScare(vending__raw(...a), 'vending');
export const waterCooler = (...a) => tagScare(waterCooler__raw(...a), 'water');
export const trashBin = (...a) => tagScare(trashBin__raw(...a), 'bin');
export const cupboard = (...a) => tagScare(cupboard__raw(...a), 'cupboard');
export const metalCabinet = (...a) => tagScare(metalCabinet__raw(...a), 'cabinet');
export const wardrobe = (...a) => tagScare(wardrobe__raw(...a), 'cupboard');
export const typewriter = (...a) => tagScare(typewriter__raw(...a), 'typewriter');
export const cart = (...a) => tagScare(cart__raw(...a), 'cart');
export const mopBucket = (...a) => tagScare(mopBucket__raw(...a), 'bin');
export const stepLadder = (...a) => tagScare(stepLadder__raw(...a), 'ladder');
export const toolbox = (...a) => tagScare(toolbox__raw(...a), 'toolbox');
export const gasCylinder = (...a) => tagScare(gasCylinder__raw(...a), 'cylinder');
export const barrel = (...a) => tagScare(barrel__raw(...a), 'cylinder');
export const generator = (...a) => tagScare(generator__raw(...a), 'generator');
export const rackEquip = (...a) => tagScare(rackEquip__raw(...a), 'rack');
export const reelDeck = (...a) => tagScare(reelDeck__raw(...a), 'reel');
export const ivStand = (...a) => tagScare(ivStand__raw(...a), 'iv');
export const privacyScreen = (...a) => tagScare(privacyScreen__raw(...a), 'curtain');
export const medCabinet = (...a) => tagScare(medCabinet__raw(...a), 'medcab');
export const oxygenTank = (...a) => tagScare(oxygenTank__raw(...a), 'cylinder');
export const sink = (...a) => tagScare(sink__raw(...a), 'water');
export const cardCatalog = (...a) => tagScare(cardCatalog__raw(...a), 'drawers');
export const microfiche = (...a) => tagScare(microfiche__raw(...a), 'crt');
export const wallFountain = (...a) => tagScare(wallFountain__raw(...a), 'water');
export const lockerBank = (...a) => tagScare(lockerBank__raw(...a), 'locker');
