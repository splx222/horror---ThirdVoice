// Surface dressing: dirt, stains, peeling paint, cracks, mould, puddles, debris and structural variety (patched floors, bare-plaster / tile bands,
// ceiling pipes, missing ceiling tiles, extinguishers, notice boards, number plates) so no corridor reads as one repeated texture.
// Everything is painted at 64–128 px with nearest filtering and merged by Area.bake() — a few draw calls per area.
import * as THREE from 'three';
import { mat, flat, glow, boxGeo, labelTex, labelMat } from '../engine/textures.js';

// ---- seeded rng ----
function rng(seed) { let s = (seed >>> 0) || 1; return () => { s |= 0; s = (s + 0x6d2b79f5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
const hash = (str) => { let h = 2166136261; for (let i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; };

// ---- value noise ----
function noiseField(w, h, cell, r) {
  const gw = Math.ceil(w / cell) + 2, gh = Math.ceil(h / cell) + 2, g = new Float32Array(gw * gh); for (let i = 0; i < g.length; i++) g[i] = r();
  return (x, y) => { const fx = x / cell, fy = y / cell, ix = Math.floor(fx), iy = Math.floor(fy), tx = fx - ix, ty = fy - iy, sx = tx * tx * (3 - 2 * tx), sy = ty * ty * (3 - 2 * ty);
    const a = g[iy * gw + ix], b = g[iy * gw + ix + 1], c = g[(iy + 1) * gw + ix], d = g[(iy + 1) * gw + ix + 1]; return (a + (b - a) * sx) + ((c + (d - c) * sx) - (a + (b - a) * sx)) * sy; };
}
const canvas = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
const finish = (c) => { const t = new THREE.CanvasTexture(c); t.magFilter = THREE.NearestFilter; t.minFilter = THREE.NearestFilter; t.generateMipmaps = false; t.colorSpace = THREE.SRGBColorSpace; return t; };
const ss = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

// pixel painter: fn(x,y,u,v) -> [r,g,b,a] or null
function paint(w, h, fn) { const c = canvas(w, h), g = c.getContext('2d'), im = g.createImageData(w, h); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const p = fn(x, y, x / w, y / h); const i = (y * w + x) * 4; if (p) { im.data[i] = p[0]; im.data[i + 1] = p[1]; im.data[i + 2] = p[2]; im.data[i + 3] = Math.max(0, Math.min(255, p[3])); } } g.putImageData(im, 0, 0); return c; }

const PAINT = {
  // vertical water streaks running down from the top of the picture
  stainV() { const r = rng(11); const n = noiseField(64, 128, 6, r); const cols = []; for (let i = 0; i < 9; i++) cols.push({ x: r() * 64, w: 1.5 + r() * 4, len: 40 + r() * 80, a: 0.25 + r() * 0.35 });
    return paint(64, 128, (x, y) => { let a = 0; for (const c of cols) { const dx = Math.abs(x - c.x - Math.sin(y * 0.08 + c.x) * 1.5); if (dx < c.w) a = Math.max(a, c.a * (1 - dx / c.w) * (1 - ss(c.len * 0.4, c.len, y)) * (0.6 + n(x, y) * 0.8)); } return a > 0.02 ? [52, 40, 24, a * 255] : null; }); },
  blotch() { const r = rng(23); const n = noiseField(128, 128, 14, r), n2 = noiseField(128, 128, 5, r);
    return paint(128, 128, (x, y, u, v) => { const d = Math.hypot(u - 0.5, v - 0.5) * 2; const m = 1 - d + (n(x, y) - 0.5) * 0.9 + (n2(x, y) - 0.5) * 0.3; const a = ss(0.12, 0.5, m); return a > 0.03 ? [34, 28, 20, a * 150] : null; }); },
  blotchL() { const r = rng(29); const n = noiseField(128, 128, 12, r), n2 = noiseField(128, 128, 4, r);
    return paint(128, 128, (x, y, u, v) => { const d = Math.hypot(u - 0.5, v - 0.5) * 2; const m = 1 - d + (n(x, y) - 0.5) * 0.9 + (n2(x, y) - 0.5) * 0.3; const a = ss(0.1, 0.5, m); return a > 0.03 ? [150, 146, 128, a * 85] : null; }); },
  // bare plaster showing through peeled paint, with a dark chipped rim and loose flakes
  peel() { const r = rng(37); const n = noiseField(128, 64, 9, r), n2 = noiseField(128, 64, 3, r);
    return paint(128, 64, (x, y, u, v) => { const d = Math.hypot((u - 0.5) * 1.1, (v - 0.46) * 1.9); const m = 1 - d + (n(x, y) - 0.5) * 0.95; if (m < 0.0) return null; const rim = ss(0.0, 0.07, m) * (1 - ss(0.07, 0.16, m)); const base = n2(x, y); if (rim > 0.1) return [58, 52, 40, 230 * rim]; if (m > 0.07) { const c = 150 + base * 55; return [c, c - 6, c - 24, 245]; } return null; }); },
  crack() { const c = canvas(64, 128), g = c.getContext('2d'), r = rng(41); g.strokeStyle = 'rgba(14,12,10,0.85)'; g.lineWidth = 1.2;
    const walk = (x, y, ang, len, w) => { g.lineWidth = w; g.beginPath(); g.moveTo(x, y); for (let i = 0; i < len; i++) { ang += (r() - 0.5) * 0.9; x += Math.sin(ang) * 3; y += Math.cos(ang) * 3; g.lineTo(x, y); if (r() < 0.07 && w > 0.8) walk(x, y, ang + (r() - 0.5) * 2, Math.floor(len * 0.4), w * 0.7); } g.stroke(); };
    walk(32, 2, 0.1, 40, 1.6); return c; },
  rustV() { const r = rng(43); const n = noiseField(64, 128, 5, r); const cols = []; for (let i = 0; i < 5; i++) cols.push({ x: 8 + r() * 48, w: 2 + r() * 4, len: 50 + r() * 70, a: 0.4 + r() * 0.4 });
    return paint(64, 128, (x, y) => { let a = 0; for (const c of cols) { const dx = Math.abs(x - c.x - Math.sin(y * 0.1 + c.x) * 1.2); if (dx < c.w) a = Math.max(a, c.a * (1 - dx / c.w) * (1 - ss(c.len * 0.3, c.len, y)) * (0.5 + n(x, y))); } return a > 0.03 ? [128 + n(x, y) * 40, 64, 26, a * 255] : null; }); },
  mold() { const r = rng(47); const n = noiseField(128, 64, 4, r), n2 = noiseField(128, 64, 14, r);
    return paint(128, 64, (x, y, u, v) => { const d = Math.hypot((u - 0.5) * 1.4, (v - 0.8) * 1.8); const m = (1 - d) * 1.2 + (n2(x, y) - 0.5) * 0.7; if (m < 0.1) return null; const sp = n(x, y); if (sp < 0.45) return null; return [26 + sp * 20, 40 + sp * 24, 22, ss(0.1, 0.6, m) * 200 * (sp - 0.35)]; }); },
  puddle() { const r = rng(53); const n = noiseField(128, 64, 10, r);
    return paint(128, 64, (x, y, u, v) => { const d = Math.hypot((u - 0.5) * 2, (v - 0.5) * 2) + (n(x, y) - 0.5) * 0.45; if (d > 1) return null; const edge = ss(0.78, 1, d); if (edge > 0.35) return [120, 135, 140, 110 * edge + 30]; const hl = Math.hypot((u - 0.35) * 3, (v - 0.35) * 5) < 0.45 ? 1 : 0; return hl ? [150, 170, 176, 120] : [10, 16, 20, 175]; }); },
  debris() { const c = canvas(128, 128), g = c.getContext('2d'), r = rng(59); for (let i = 0; i < 26; i++) { g.save(); g.translate(r() * 128, r() * 128); g.rotate(r() * 6.28); const w = 6 + r() * 14, h = 5 + r() * 10, t = r(); g.fillStyle = t < 0.6 ? `rgba(${196 + r() * 30},${190 + r() * 28},${164 + r() * 20},0.96)` : t < 0.85 ? 'rgba(70,64,52,0.9)' : 'rgba(140,138,128,0.9)'; g.fillRect(-w / 2, -h / 2, w, h);
      if (t < 0.6) { g.fillStyle = 'rgba(40,40,40,0.7)'; for (let l = 0; l < h / 3; l++) g.fillRect(-w / 2 + 1, -h / 2 + 1 + l * 3, w * (0.4 + r() * 0.5), 1); } g.restore(); } return c; },
  hazard() { return paint(128, 16, (x, y) => { const k = ((x + y) >> 3) & 1; const w = (Math.sin(x * 1.7 + y * 3.1) * 0.5 + 0.5); const worn = w > 0.82 ? 0.25 : 1; return k ? [196, 160, 30, 235 * worn] : [24, 22, 18, 235 * worn]; }); },
  stripe() { return paint(128, 8, (x, y) => { const w = Math.sin(x * 0.9) * Math.sin(y * 7) > 0.8; return w ? null : [190, 170, 60, 210]; }); },
  tally() { const c = canvas(64, 64), g = c.getContext('2d'), r = rng(61); g.strokeStyle = 'rgba(205,200,184,0.85)'; g.lineWidth = 1; for (let row = 0; row < 3; row++) for (let k = 0; k < 4; k++) { const x = 6 + k * 5 + (row % 2) * 3, y = 8 + row * 16; g.beginPath(); g.moveTo(x + r() - 0.5, y); g.lineTo(x + r() - 0.5, y + 11); g.stroke(); } for (let row = 0; row < 3; row++) { g.beginPath(); g.moveTo(3 + (row % 2) * 3, 8 + row * 16 + 8); g.lineTo(28, 8 + row * 16 + 2); g.stroke(); } return c; },
  prints() { const c = canvas(64, 256), g = c.getContext('2d'); for (let i = 0; i < 8; i++) { const x = i % 2 ? 40 : 22, y = 10 + i * 30; g.fillStyle = 'rgba(46,34,22,0.65)'; g.beginPath(); g.ellipse(x, y, 7, 11, 0.1, 0, 6.28); g.fill(); g.beginPath(); g.ellipse(x, y + 18, 5, 6, 0.1, 0, 6.28); g.fill(); } return c; },
  leak() { const r = rng(67); const n = noiseField(128, 128, 9, r);
    return paint(128, 128, (x, y, u, v) => { const d = Math.hypot(u - 0.5, v - 0.5) * 2 + (n(x, y) - 0.5) * 0.35; if (d > 1) return null; const ring = Math.abs(d - 0.8) < 0.07 ? 0.55 : 0; const fill = (1 - d) * 0.45 + ring; return [70, 52, 30, 255 * Math.min(0.7, fill)]; }); },
  scorch() { const r = rng(71); const n = noiseField(128, 128, 7, r); return paint(128, 128, (x, y, u, v) => { const d = Math.hypot(u - 0.5, v - 0.5) * 2 + (n(x, y) - 0.5) * 0.5; return d < 1 ? [10, 9, 8, 200 * (1 - d)] : null; }); },
  // drag marks / long smears across a floor
  smear() { const r = rng(73); const n = noiseField(128, 32, 6, r); return paint(128, 32, (x, y, u, v) => { const d = Math.abs(v - 0.5) * 2 + (n(x, y) - 0.5) * 0.5; const a = (1 - ss(0.4, 1, d)) * (1 - ss(0.6, 1, Math.abs(u - 0.5) * 2)); return a > 0.05 ? [30, 22, 16, a * 190] : null; }); },
};
export { rng, STYLES_REF as STYLES };
const texCache = {}, matCache = {};
function decalMat(kind) {
  if (matCache[kind]) return matCache[kind];
  const t = finish(PAINT[kind]()); texCache[kind] = t;
  const m = labelMat(t); m.transparent = true; m.depthWrite = false; m.polygonOffset = true; m.polygonOffsetFactor = -2; m.polygonOffsetUnits = -2; m.userData.decal = kind; m.needsUpdate = true;
  return (matCache[kind] = m);
}
const ASPECT = { stainV: 0.5, blotch: 1, blotchL: 1, peel: 2, crack: 0.5, rustV: 0.5, mold: 2, puddle: 2, debris: 1, hazard: 8, stripe: 16, tally: 1, prints: 0.25, leak: 1, scorch: 1, smear: 4 };

// ---- placement primitives ----
// a "face" is a wall plane: { axis:'x'|'z' (the direction the wall runs), fixed (coord on the other axis), dir (+1/-1 inward normal), a0, a1 }
function planeAt(face, s, y, w, h, off) {
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), null);
  if (face.axis === 'x') { m.position.set(s, y, face.fixed + face.dir * off); m.rotation.y = face.dir > 0 ? 0 : Math.PI; }
  else { m.position.set(face.fixed + face.dir * off, y, s); m.rotation.y = face.dir > 0 ? Math.PI / 2 : -Math.PI / 2; }
  return m;
}
function put(area, mesh, material, o) {
  mesh.material = material; mesh.receiveShadow = true; mesh.castShadow = false; mesh.renderOrder = 1;
  if (o.parent) o.parent.add(mesh); else { area.group.add(mesh); mesh.userData.bake = true; } return mesh;
}
const inGap = (s, w, gaps) => gaps && gaps.some((g) => Math.abs(s - g.at) < (g.w ?? 1.6) / 2 + w / 2);

export function wallDecals(area, face, kinds, n, o = {}) {
  const r = o.rand || rng(o.seed ?? 1), h = o.h ?? 2.8, y0 = o.y ?? 0, inset = o.inset ?? 0.165, len = face.a1 - face.a0;
  for (let i = 0; i < n; i++) {
    const kind = kinds[Math.floor(r() * kinds.length)]; const asp = ASPECT[kind];
    let w, hh; if (asp >= 1) { w = (o.size ?? 1.1) * (0.7 + r() * 0.8) * Math.min(asp, 2); hh = w / asp; } else { hh = (o.size ?? 1.1) * (0.9 + r() * 0.9) * 1.1; w = hh * asp; }
    if (kind === 'stainV' || kind === 'rustV') { hh = Math.min(hh * 1.5, h - 0.1); }
    const s = face.a0 + w / 2 + r() * Math.max(0.01, len - w);
    if (inGap(s, w, o.gaps)) continue;
    let y;
    if (kind === 'stainV' || kind === 'rustV') y = y0 + h - hh / 2 - 0.02;           // hang from the ceiling
    else if (kind === 'mold' || kind === 'puddle') y = y0 + hh / 2 + 0.02 + r() * 0.2; // low
    else y = y0 + 0.4 + hh / 2 + r() * Math.max(0.01, h - 0.8 - hh);
    if (o.minY != null && y - hh / 2 < y0 + o.minY) { if (o.minY + hh > h - 0.05) continue; y = y0 + o.minY + hh / 2; }
    const m = planeAt(face, s, y, w, hh, inset + r() * 0.004); if (r() < 0.5 && (kind === 'peel' || kind === 'blotch' || kind === 'mold')) m.scale.x = -1;
    m.geometry = new THREE.PlaneGeometry(w, hh); put(area, m, decalMat(kind), o);
  }
}
export function floorDecals(area, x0, z0, x1, z1, kinds, n, o = {}) {
  const r = o.rand || rng(o.seed ?? 2), y = (o.y ?? 0) + 0.011;
  for (let i = 0; i < n; i++) {
    const kind = kinds[Math.floor(r() * kinds.length)]; const asp = ASPECT[kind] || 1; const sz = (o.size ?? 1.4) * (0.6 + r() * 0.9);
    let w, hh; if (kind === 'prints') { w = 0.5; hh = 2.0; } else if (asp >= 1) { w = sz * Math.min(asp, 2.4); hh = w / asp; } else { hh = sz; w = hh * asp; }
    w = Math.min(w, (x1 - x0) - 0.1); hh = Math.min(hh, (z1 - z0) - 0.1); if (w < 0.1 || hh < 0.1) continue;
    const cx = x0 + w / 2 + 0.05 + r() * ((x1 - x0) - w - 0.1), cz = z0 + hh / 2 + 0.05 + r() * ((z1 - z0) - hh - 0.1);
    const g = new THREE.PlaneGeometry(w, hh); g.rotateX(-Math.PI / 2); const m = new THREE.Mesh(g, null); m.position.set(cx, y + r() * 0.004, cz);
    if (o.randRot !== false) m.rotation.y = r() * Math.PI * 2; put(area, m, decalMat(kind), o);
  }
}
export function ceilingDecals(area, x0, z0, x1, z1, y, n, o = {}) {
  const r = o.rand || rng(o.seed ?? 3);
  for (let i = 0; i < n; i++) {
    const sz = (o.size ?? 1.6) * (0.6 + r() * 0.9); const w = Math.min(sz, x1 - x0 - 0.1), hh = Math.min(sz, z1 - z0 - 0.1); if (w < 0.2 || hh < 0.2) continue;
    const g = new THREE.PlaneGeometry(w, hh); g.rotateX(Math.PI / 2); const m = new THREE.Mesh(g, null); m.position.set(x0 + w / 2 + r() * ((x1 - x0) - w), y - 0.012, z0 + hh / 2 + r() * ((z1 - z0) - hh)); m.rotation.y = r() * 6;
    put(area, m, decalMat(r() < 0.7 ? 'leak' : 'blotch'), o);
  }
}

// ---- structural variety ----
export function band(area, face, s0, s1, y0, y1, material, o = {}) { // thin slab laid over a wall face, to change its surface for a stretch
  const len = s1 - s0, hh = y1 - y0, off = o.off ?? 0.15, th = 0.014;
  const m = area.box(face.axis === 'x' ? (s0 + s1) / 2 : face.fixed + face.dir * off, y0 + hh / 2 + (o.y ?? 0), face.axis === 'x' ? face.fixed + face.dir * off : (s0 + s1) / 2, face.axis === 'x' ? len : th, hh, face.axis === 'x' ? th : len, material, { cast: false, texel: o.texel ?? 1.6, parent: o.parent });
  return m;
}

export function wallSections(area, face, o) {
  const r = o.rand, gaps = o.gaps || [], mats = o.bands || []; if (!mats.length) return;
  let s = face.a0 + r() * 2.5; const h = o.h ?? 2.8;
  while (s < face.a1 - 2) {
    const len = 2.5 + r() * 3.5, e = Math.min(face.a1, s + len); const mid = (s + e) / 2;
    // cut the band around door gaps so doors are never covered
    const cuts = gaps.filter((g) => g.at + (g.w ?? 1.6) / 2 > s && g.at - (g.w ?? 1.6) / 2 < e).sort((a, b) => a.at - b.at);
    const segs = []; let c = s; for (const g of cuts) { const g0 = g.at - (g.w ?? 1.6) / 2, g1 = g.at + (g.w ?? 1.6) / 2; if (g0 - c > 0.4) segs.push([c, g0]); c = Math.max(c, g1); } if (e - c > 0.4) segs.push([c, e]);
    const pick = mats[Math.floor(r() * mats.length)]; const full = r() < 0.45;
    for (const [a, b] of segs) band(area, face, a, b, full ? 0.04 : (o.low ?? 1.1) * 0.0 + 0.04, full ? h - 0.04 : (o.low ?? 1.1), pick, { parent: o.parent, y: o.y ?? 0, off: 0.15 + r() * 0.001 });
    s = e + 1 + r() * 4;
  }
}

export function floorPatches(area, x0, z0, x1, z1, mats, n, o) {
  const r = o.rand, y = (o.y ?? 0) + 0.007;
  for (let i = 0; i < n; i++) {
    const w = Math.min(x1 - x0 - 0.1, 0.9 + r() * 1.8), d = Math.min(z1 - z0 - 0.1, 0.7 + r() * 1.3); if (w < 0.3 || d < 0.3) continue;
    const cx = x0 + w / 2 + 0.05 + r() * ((x1 - x0) - w - 0.1), cz = z0 + d / 2 + 0.05 + r() * ((z1 - z0) - d - 0.1);
    const pick = mats[Math.floor(r() * mats.length)]; const m = area.box(cx, y, cz, w, 0.008, d, pick, { cast: false, texel: 1.3, parent: o.parent }); m.rotation.y = 0;
    // frayed dark edge so a patch reads as damage rather than a tile
    floorDecals(area, cx - w / 2 - 0.1, cz - d / 2 - 0.1, cx + w / 2 + 0.1, cz + d / 2 + 0.1, ['blotch'], 1, { rand: r, y: o.y, size: Math.max(w, d) * 1.2, parent: o.parent, randRot: false });
  }
}

export function ceilingPipes(area, x0, x1, zs, y, o) {
  const r = o.rand, ml = ['metalDark', 0x5a5a52], mr = ['rust', 0x8a7458];
  for (const z of zs) {
    const th = 0.07 + r() * 0.05; const p = area.box((x0 + x1) / 2, y, z, x1 - x0, th, th, r() < 0.5 ? mr : ml, { cast: false, texel: 1, parent: o.parent });
    for (let x = x0 + 1 + r() * 2; x < x1 - 0.5; x += 2.6 + r() * 1.6) area.box(x, y + th / 2 + 0.04, z, 0.05, 0.1, th + 0.04, ['metalDark', 0x333330], { cast: false, parent: o.parent });
    // a valve wheel or a joint here and there
    for (let x = x0 + 3 + r() * 4; x < x1 - 2; x += 7 + r() * 6) { area.box(x, y, z, 0.12, th + 0.05, th + 0.05, ['metal', 0x777770], { cast: false, parent: o.parent }); if (r() < 0.5) area.box(x, y - 0.12, z, 0.02, 0.18, 0.02, 'metalDark', { cast: false, parent: o.parent }); }
  }
}

export function wallStuff(area, face, o) {
  const r = o.rand, gaps = o.gaps || [], len = face.a1 - face.a0, par = { parent: o.parent };
  const free = (s, w) => !inGap(s, w, gaps);
  const base = o.base ?? 0.11, low = o.lowBase ?? base;
  const at = (s, y, dep, yb = y) => { const off = (yb < (o.dadoH ?? 0) + 0.01 ? low : base) + dep / 2; return face.axis === 'x' ? [s, y, face.fixed + face.dir * off] : [face.fixed + face.dir * off, y, s]; };
  const sz = (w, h, d) => face.axis === 'x' ? [w, h, d] : [d, h, w];
  const bx = (s, y, w, h, d, m, cast = false) => { const p = at(s, y, d, y - h / 2), q = sz(w, h, d); return area.box(p[0], p[1], p[2], q[0], q[1], q[2], m, { cast, texel: 1, ...par }); };
  const nExt = o.extinguishers ?? Math.round(len / 14), nBoards = o.boards ?? Math.round(len / 11), nPlates = o.plates ?? 0;
  for (let i = 0; i < nExt; i++) { const s = face.a0 + 2 + r() * (len - 4); if (!free(s, 0.5)) continue; bx(s, 1.0, 0.16, 0.5, 0.12, ['rust', 0xa02820]); bx(s, 1.3, 0.1, 0.08, 0.1, 'black'); bx(s, 0.76, 0.22, 0.04, 0.03, ['metalDark', 0x333]); bx(s, 1.55, 0.3, 0.2, 0.03, ['paper', 0xd8d0b0]); }
  for (let i = 0; i < nBoards; i++) { const s = face.a0 + 1.5 + r() * (len - 3); if (!free(s, 1.0)) continue; bx(s, 1.5, 0.9, 0.6, 0.025, ['wood', 0x7a5a38]); bx(s, 1.5, 0.84, 0.54, 0.035, ['fabric', 0x8a6a48]); for (let k = 0; k < 4; k++) bx(s - 0.2 + (k % 2) * 0.28 + r() * 0.05, 1.42 + (k > 1 ? 0.14 : -0.1) + r() * 0.06, 0.16 + r() * 0.06, 0.2, 0.04, ['paper', 0xcfc8b0]); }
  const labs = o.labels || []; for (let i = 0; i < nPlates; i++) { const s = face.a0 + 3 + r() * (len - 6); if (!free(s, 0.5)) continue; const lab = labs[Math.floor(r() * labs.length)] || ['B-' + Math.floor(10 + r() * 80)]; const t = new THREE.Mesh(new THREE.PlaneGeometry(0.3, 0.14), labelMat(labelTex(lab, { w: 96, h: 48, bg: '#bdb79a', fg: '#222', size: 14 }))); const p = at(s, 1.95, 0.012); t.position.set(p[0], p[1], p[2]); if (face.axis === 'x') t.rotation.y = face.dir > 0 ? 0 : Math.PI; else t.rotation.y = face.dir > 0 ? Math.PI / 2 : -Math.PI / 2; (o.parent || area.group).add(t); }
  // electrical conduit with junction boxes along the wall
  if (o.conduit) { const y = o.h - 0.35, a = face.a0 + 0.2, b = face.a1 - 0.2; bx((a + b) / 2, y, b - a, 0.035, 0.035, ['metalDark', 0x555550]); for (let s = a + 1.5; s < b - 1; s += 2.5 + r() * 2.5) bx(s, y, 0.12, 0.1, 0.06, ['metal', 0x6a6a64]); }
  // a radiator or vent grille low on the wall
  for (let i = 0; i < (o.vents ?? 1); i++) { const s = face.a0 + 3 + r() * (len - 6); if (!free(s, 0.8)) continue; const vy = o.ventY ?? 0.3; bx(s, vy, 0.5, 0.18, 0.02, 'black'); for (let k = 0; k < 4; k++) bx(s, vy - 0.06 + k * 0.04, 0.46, 0.012, 0.03, ['metal', 0x6a6a64]);
    (area.rawSpots ||= []).push({ kind: 'vent', local: at(s, vy, 0.02), parent: o.parent || null }); } // something lives in the duct (audio/objscares.js)
}

export function ceilingFeatures(area, x0, z0, x1, z1, y, o) {
  const r = o.rand;
  // missing ceiling tiles: a dark recess with hanging cable
  const n = o.holes ?? Math.round((x1 - x0) / 12);
  for (let i = 0; i < n; i++) { const w = 0.6 + r() * 0.5, d = Math.min(z1 - z0 - 0.4, 0.6 + r() * 0.3), cx = x0 + 1.5 + r() * (x1 - x0 - 3), cz = (z0 + z1) / 2 + (r() - 0.5) * Math.max(0, z1 - z0 - d - 0.3);
    area.box(cx, y - 0.015, cz, w, 0.02, d, ['black', 0x08090a], { cast: false, parent: o.parent }); area.box(cx - w / 2 + 0.02, y - 0.1, cz, 0.04, 0.2, d, ['metalDark', 0x444], { cast: false, parent: o.parent });
    if (r() < 0.6) { area.box(cx + (r() - 0.5) * w * 0.5, y - 0.2, cz + (r() - 0.5) * d * 0.4, 0.012, 0.4, 0.012, 'black', { cast: false, parent: o.parent }); }
    (area.rawSpots ||= []).push({ kind: 'ceiling', local: [cx, y + 0.15, cz], parent: o.parent || null }); } // a gap in the ceiling: something up there (audio/objscares.js)
  // ceiling panel seams so the ceiling isn't one flat sheet
  if (o.seams !== false) for (let x = x0 + 1.2; x < x1; x += 1.2) area.box(x, y - 0.006, (z0 + z1) / 2, 0.012, 0.01, z1 - z0, ['black', 0x1a1a18], { cast: false, parent: o.parent });
}

// ---- high-level entry points ----
// (STYLES is exported under the name STYLES via STYLES_REF below)
const STYLES = {
  admin: { wall: ['stainV', 'stainV', 'peel', 'crack', 'mold', 'tally', 'blotch'], floor: ['blotch', 'puddle', 'debris', 'blotchL', 'smear', 'prints'], bands: [['plaster', 0x9a9484], ['concreteDark', 0x8a8c82], ['paintBeige', 0xa89e80]], patches: [['concrete', 0x8a8a80], ['tileFloorGreen', 0x9aa090], ['carpet', 0x6a5a52]], hazard: false },
  medical: { wall: ['stainV', 'crack', 'mold', 'blotch', 'peel', 'rustV'], floor: ['blotch', 'puddle', 'blotchL', 'smear', 'debris'], bands: [['paintGreen', 0x8f9e88], ['plaster', 0xa8a898], ['concreteDark', 0x8c9088]], patches: [['tileCheck', 0xaab0a8], ['concrete', 0x8a8c84], ['linoleum', 0x8a9488]], hazard: false },
  concrete: { wall: ['stainV', 'rustV', 'crack', 'crack', 'mold', 'blotch', 'peel'], floor: ['blotch', 'puddle', 'debris', 'smear', 'scorch', 'blotchL'], bands: [['concrete', 0x8c8c84], ['rust', 0x8c7258], ['plaster', 0x8a8678]], patches: [['concreteDark', 0x6a6c64], ['asphalt', 0x5a5a56], ['mud', 0x6a5a48]], hazard: true },
  tile: { wall: ['stainV', 'crack', 'mold', 'blotch', 'peel'], floor: ['blotch', 'puddle', 'debris', 'blotchL'], bands: [['tileWhite', 0xc0c8c0], ['plaster', 0xa0a090]], patches: [['concrete', 0x7a7c74], ['tileFloorGreen', 0x909888]], hazard: false },
  room: { wall: ['stainV', 'crack', 'mold', 'blotch', 'peel'], floor: ['blotch', 'debris', 'blotchL', 'puddle'], bands: [], patches: [], hazard: false },
};

const STYLES_REF = STYLES;
// A corridor that runs along `axis`, spanning [a0,a1] on that axis and [b0,b1] across it.
// gaps: {n:[{at,w}], s:[{at,w}]} door positions on the two long walls (n = low-b side, s = high-b side). walls are assumed 0.22 thick, centred on b0/b1.
export function dressCorridor(area, o) {
  const st = STYLES[o.style || 'admin'], rand = rng(o.seed ?? hash((area.name || 'a') + (o.style || ''))), axis = o.axis || 'x', y = o.y ?? 0, h = o.h ?? 2.8, par = { parent: o.parent };
  const [a0, a1, b0, b1] = [o.a0, o.a1, o.b0, o.b1], len = a1 - a0, dens = o.density ?? 1;
  const faceN = { axis, fixed: b0, dir: 1, a0: a0 + 0.2, a1: a1 - 0.2 }, faceS = { axis, fixed: b1, dir: -1, a0: a0 + 0.2, a1: a1 - 0.2 };
  const gapsN = o.gaps?.n || [], gapsS = o.gaps?.s || [];
  const common = { rand, h, y, ...par };
  // 1. wall surface sections (bare plaster / tile / patched paint) — different stretches look different
  if (st.bands.length && o.sections !== false) { wallSections(area, faceN, { ...common, gaps: gapsN, bands: st.bands.map((b) => (Array.isArray(b) ? b : b)) }); wallSections(area, faceS, { ...common, gaps: gapsS, bands: st.bands }); }
  // 2. dirt decals on both walls, floor, ceiling
  const nW = Math.round((len / 3.2) * dens);
  wallDecals(area, faceN, st.wall, nW, { ...common, gaps: gapsN, size: 1.3, inset: o.inset }); wallDecals(area, faceS, st.wall, nW, { ...common, gaps: gapsS, size: 1.3, inset: o.inset });
  const flr = axis === 'x' ? [a0, b0 + 0.15, a1, b1 - 0.15] : [b0 + 0.15, a0, b1 - 0.15, a1];
  floorDecals(area, ...flr, st.floor, Math.round((len / 2.0) * dens), { rand, y, size: 1.7, ...par });
  if (st.patches.length && o.patches !== false) floorPatches(area, ...flr, st.patches, Math.round((len / 9) * dens), { rand, y, ...par });
  if (st.hazard && axis === 'x') { /* hazard line hugging the north wall */ const g = new THREE.PlaneGeometry(Math.min(len - 1, 10), 0.14); g.rotateX(-Math.PI / 2); for (let i = 0; i < Math.floor(len / 14); i++) { const m = new THREE.Mesh(g, null); m.position.set(a0 + 4 + i * 14 + rand() * 3, y + 0.012, b0 + 0.38); put(area, m, decalMat('hazard'), par); } }
  // 3. ceiling: pipes, stains, missing tiles, seams
  const cz = axis === 'x' ? [b0 + 0.3, b1 - 0.3] : [b0 + 0.3, b1 - 0.3];
  if (axis === 'x') {
    if (o.pipes !== false) ceilingPipes(area, a0 + 0.3, a1 - 0.3, [b0 + 0.3 + rand() * 0.15, ...(rand() < 0.5 ? [b1 - 0.3] : [])], y + h - 0.2, { rand, ...par });
    ceilingDecals(area, a0, b0, a1, b1, y + h, Math.round((len / 6) * dens), { rand, size: 1.8, ...par });
    ceilingFeatures(area, a0 + 1, b0 + 0.3, a1 - 1, b1 - 0.3, y + h, { rand, seams: o.seams, holes: o.holes, ...par });
  }
  // 4. wall dressing: extinguishers, notice boards, number plates, conduit, vents
  wallStuff(area, faceN, { ...common, gaps: gapsN, extinguishers: o.extinguishers, boards: o.boards, plates: o.plates ?? Math.round(len / 18), labels: o.labels, conduit: o.conduit, vents: o.vents });
  wallStuff(area, faceS, { ...common, gaps: gapsS, extinguishers: o.extinguishers, boards: o.boards, plates: o.plates ?? Math.round(len / 18), labels: o.labels, conduit: o.conduit, vents: o.vents });
}

// A rectangular room (walls centred on the rectangle's edges, 0.22 thick): decals on its four inner faces, the floor and the ceiling.
export function dressRoom(area, x0, z0, x1, z1, o = {}) {
  const st = STYLES[o.style || 'room'], rand = rng(o.seed ?? hash(area.name + x0 + z0)), y = o.y ?? 0, h = o.h ?? 2.8, par = { parent: o.parent }, inset = o.inset ?? 0.125, dens = o.density ?? 1;
  const faces = [{ axis: 'x', fixed: z0, dir: 1, a0: x0 + 0.2, a1: x1 - 0.2 }, { axis: 'x', fixed: z1, dir: -1, a0: x0 + 0.2, a1: x1 - 0.2 }, { axis: 'z', fixed: x0, dir: 1, a0: z0 + 0.2, a1: z1 - 0.2 }, { axis: 'z', fixed: x1, dir: -1, a0: z0 + 0.2, a1: z1 - 0.2 }];
  const gp = o.gaps || {}; const gl = [gp.n, gp.s, gp.w, gp.e];
  faces.forEach((f, i) => { const len = f.a1 - f.a0; wallDecals(area, f, st.wall, Math.max(1, Math.round(len / 3 * dens)), { rand, h, y, inset, gaps: gl[i], size: 1.1, ...par }); });
  floorDecals(area, x0 + 0.15, z0 + 0.15, x1 - 0.15, z1 - 0.15, st.floor, Math.max(2, Math.round(((x1 - x0) * (z1 - z0)) / 14 * dens)), { rand, y, size: 1.4, ...par });
  ceilingDecals(area, x0, z0, x1, z1, y + h, Math.max(1, Math.round(((x1 - x0) * (z1 - z0)) / 30 * dens)), { rand, size: 1.5, ...par });
  if (st.patches.length && o.patches) floorPatches(area, x0 + 0.15, z0 + 0.15, x1 - 0.15, z1 - 0.15, st.patches, o.patches, { rand, y, ...par });
}

// Open ground rectangle: mud / puddle / debris decals only
export function dressGround(area, x0, z0, x1, z1, kinds, n, o = {}) { floorDecals(area, x0, z0, x1, z1, kinds, n, { rand: rng(o.seed ?? 5), y: o.y ?? 0, size: o.size ?? 2.2, ...o }); }
