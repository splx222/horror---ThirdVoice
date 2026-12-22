// Procedural PSX-style textures (128/256 px, nearest filtering) + sign/label painter + materials with vertex snapping.
import * as THREE from 'three';
import { snapUniform } from './renderer.js';

// ---------- seeded random ----------
let _s = 1337;
export function seed(n) { _s = n >>> 0; }
export function rnd() { _s = (_s * 1664525 + 1013904223) >>> 0; return _s / 4294967296; }
const rr = (a, b) => a + (b - a) * rnd();
const rgb = (r, g, b) => `rgb(${r | 0},${g | 0},${b | 0})`;

function canvas(w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; }
function fillNoise(g, w, h, base, amp, cell = 1) {
  for (let y = 0; y < h; y += cell) for (let x = 0; x < w; x += cell) {
    const n = (rnd() - 0.5) * amp;
    g.fillStyle = rgb(base[0] + n, base[1] + n, base[2] + n); g.fillRect(x, y, cell, cell);
  }
}
// stains: each one an irregular cluster of overlapping lobes (not a round dot), wrapped across the tile edges so the
// repeat has no seam; a few are faint and large, most small
function blotches(g, w, h, n, col, aMin, aMax, rMin, rMax) {
  for (let i = 0; i < n; i++) {
    const x0 = rnd() * w, y0 = rnd() * h, r0 = rr(rMin, rMax), a = rr(aMin, aMax), lobes = 2 + Math.floor(rnd() * 5);
    g.fillStyle = `rgba(${col[0]},${col[1]},${col[2]},${(a / Math.sqrt(lobes) * 1.25).toFixed(3)})`;
    let x = x0, y = y0;
    for (let k = 0; k < lobes; k++) {
      const r = r0 * rr(0.35, 0.8), e = rr(0.45, 1.5), rot = rnd() * 3;
      for (const ox of [0, -w, w]) for (const oy of [0, -h, h]) { if (x + ox < -r * 1.6 || x + ox > w + r * 1.6 || y + oy < -r * 1.6 || y + oy > h + r * 1.6) continue; g.beginPath(); g.ellipse(x + ox, y + oy, r, r * e, rot, 0, 6.3); g.fill(); }
      x += rr(-1, 1) * r0 * 0.9; y += rr(-1, 1) * r0 * 0.9;
    }
  }
}
function streaks(g, w, h, n, col, a, len) {
  for (let i = 0; i < n; i++) {
    const x = rnd() * w, y = rnd() * h * 0.6, l = rr(len * 0.3, len);
    g.fillStyle = `rgba(${col[0]},${col[1]},${col[2]},${a * rr(0.4, 1)})`;
    g.fillRect(x, y, rr(1, 2.5), l);
  }
}
function cracks(g, w, h, n, col) {
  g.strokeStyle = `rgba(${col[0]},${col[1]},${col[2]},0.7)`; g.lineWidth = 1;
  for (let i = 0; i < n; i++) {
    let x = rnd() * w, y = rnd() * h; g.beginPath(); g.moveTo(x, y);
    for (let k = 0; k < 6; k++) { x += rr(-8, 8); y += rr(2, 12); g.lineTo(x, y); }
    g.stroke();
  }
}

const painters = {
  concrete(g, w, h) {
    fillNoise(g, w, h, [112, 112, 106], 30, 2);
    blotches(g, w, h, 40, [60, 60, 56], 0.08, 0.2, 6, 22);
    blotches(g, w, h, 20, [150, 150, 140], 0.05, 0.12, 5, 16);
    cracks(g, w, h, 4, [40, 40, 38]);
    streaks(g, w, h, 12, [40, 44, 40], 0.25, 50);
  },
  concreteDark(g, w, h) {
    fillNoise(g, w, h, [70, 72, 70], 26, 2);
    blotches(g, w, h, 40, [30, 32, 30], 0.1, 0.25, 6, 24);
    cracks(g, w, h, 5, [20, 20, 20]);
    streaks(g, w, h, 14, [25, 30, 26], 0.3, 60);
  },
  paintGreen(g, w, h) { // dirty green over grey plaster, peeling
    fillNoise(g, w, h, [96, 118, 98], 18, 2);
    // dado band bottom darker
    g.fillStyle = 'rgba(40,52,44,0.5)'; g.fillRect(0, h * 0.68, w, h * 0.32);
    g.fillStyle = 'rgba(30,38,32,0.7)'; g.fillRect(0, h * 0.68, w, 2);
    blotches(g, w, h, 18, [140, 140, 130], 0.8, 0.95, 3, 12); // peeled plaster
    blotches(g, w, h, 28, [58, 70, 58], 0.12, 0.3, 6, 18);
    streaks(g, w, h, 14, [40, 48, 40], 0.3, 70);
    blotches(g, w, h, 6, [96, 80, 52], 0.18, 0.35, 5, 14); // rust stains
  },
  paintBeige(g, w, h) {
    fillNoise(g, w, h, [150, 138, 112], 16, 2);
    g.fillStyle = 'rgba(70,58,44,0.5)'; g.fillRect(0, h * 0.7, w, h * 0.3);
    blotches(g, w, h, 20, [90, 80, 60], 0.1, 0.25, 6, 18);
    blotches(g, w, h, 10, [150, 150, 140], 0.6, 0.85, 3, 9);
    streaks(g, w, h, 10, [70, 60, 44], 0.3, 60);
  },
  plaster(g, w, h) {
    fillNoise(g, w, h, [132, 132, 126], 22, 2);
    blotches(g, w, h, 30, [80, 80, 74], 0.1, 0.22, 6, 20);
    cracks(g, w, h, 3, [50, 50, 46]);
  },
  tileCheck(g, w, h) { // black & dirty white checker (reference photo)
    const n = 4, s = w / n;
    for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
      const dark = (x + y) & 1;
      g.fillStyle = dark ? rgb(44, 46, 43) : rgb(140, 140, 131); g.fillRect(x * s, y * s, s, s);
    }
    fillNoiseOver(g, w, h, 26); blotches(g, w, h, 24, [50, 46, 40], 0.12, 0.3, 5, 14);
    g.strokeStyle = 'rgba(15,15,15,0.7)'; g.lineWidth = 1;
    for (let i = 0; i <= n; i++) { g.beginPath(); g.moveTo(i * s, 0); g.lineTo(i * s, h); g.stroke(); g.beginPath(); g.moveTo(0, i * s); g.lineTo(w, i * s); g.stroke(); }
  },
  tileWhite(g, w, h) { // hospital wall tile, greenish white
    const n = 4, s = w / n;
    g.fillStyle = rgb(166, 178, 166); g.fillRect(0, 0, w, h);
    fillNoiseOver(g, w, h, 18);
    g.strokeStyle = 'rgba(70,80,70,0.85)'; g.lineWidth = 1;
    for (let i = 0; i <= n; i++) { g.beginPath(); g.moveTo(i * s, 0); g.lineTo(i * s, h); g.stroke(); g.beginPath(); g.moveTo(0, i * s); g.lineTo(w, i * s); g.stroke(); }
    blotches(g, w, h, 20, [90, 96, 70], 0.1, 0.25, 6, 16);
    streaks(g, w, h, 10, [60, 66, 50], 0.35, 70);
  },
  tileFloorGreen(g, w, h) {
    const n = 4, s = w / n;
    for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const v = rr(-8, 8); g.fillStyle = rgb(120 + v, 138 + v, 120 + v); g.fillRect(x * s, y * s, s, s); }
    fillNoiseOver(g, w, h, 22);
    g.strokeStyle = 'rgba(30,36,30,0.8)'; for (let i = 0; i <= n; i++) { g.beginPath(); g.moveTo(i * s, 0); g.lineTo(i * s, h); g.stroke(); g.beginPath(); g.moveTo(0, i * s); g.lineTo(w, i * s); g.stroke(); }
    blotches(g, w, h, 18, [40, 44, 34], 0.15, 0.35, 6, 20);
  },
  wood(g, w, h) {
    fillNoise(g, w, h, [92, 62, 38], 14, 2);
    for (let y = 0; y < h; y += h / 6) { g.fillStyle = 'rgba(25,16,8,0.7)'; g.fillRect(0, y, w, 1.5); }
    for (let i = 0; i < 30; i++) { g.fillStyle = `rgba(40,26,14,${rr(0.15, 0.4)})`; g.fillRect(rnd() * w, rnd() * h, rr(10, 40), 1); }
    blotches(g, w, h, 8, [20, 14, 8], 0.2, 0.4, 3, 8);
  },
  woodDark(g, w, h) {
    fillNoise(g, w, h, [52, 36, 24], 12, 2);
    for (let y = 0; y < h; y += h / 5) { g.fillStyle = 'rgba(14,8,4,0.8)'; g.fillRect(0, y, w, 1.5); }
    for (let i = 0; i < 30; i++) { g.fillStyle = `rgba(20,12,6,${rr(0.2, 0.5)})`; g.fillRect(rnd() * w, rnd() * h, rr(10, 40), 1); }
  },
  floorWood(g, w, h) {
    fillNoise(g, w, h, [110, 80, 52], 14, 2);
    const pw = w / 4; for (let x = 0; x < w; x += pw) { g.fillStyle = 'rgba(30,20,10,0.8)'; g.fillRect(x, 0, 1.5, h); g.fillStyle = `rgba(0,0,0,${rr(0, 0.12)})`; g.fillRect(x + 1, 0, pw, h); }
    for (let i = 0; i < 30; i++) { g.fillStyle = 'rgba(50,34,18,0.3)'; g.fillRect(rnd() * w, rnd() * h, 1, rr(10, 30)); }
  },
  metal(g, w, h) {
    fillNoise(g, w, h, [96, 98, 96], 20, 2);
    blotches(g, w, h, 25, [120, 66, 34], 0.15, 0.4, 3, 14);
    streaks(g, w, h, 18, [90, 50, 28], 0.4, 70);
    g.fillStyle = 'rgba(30,30,30,0.8)'; for (let i = 0; i < 4; i++) { g.fillRect(rnd() * w, rnd() * h, 2, 2); }
  },
  metalDark(g, w, h) {
    fillNoise(g, w, h, [58, 60, 60], 18, 2);
    blotches(g, w, h, 18, [90, 52, 30], 0.15, 0.35, 3, 12);
    streaks(g, w, h, 14, [30, 32, 32], 0.4, 70);
  },
  rust(g, w, h) {
    fillNoise(g, w, h, [110, 60, 32], 34, 2);
    blotches(g, w, h, 30, [60, 30, 16], 0.2, 0.5, 3, 12);
    blotches(g, w, h, 20, [150, 92, 50], 0.15, 0.4, 3, 9);
  },
  ceiling(g, w, h) {
    fillNoise(g, w, h, [120, 118, 108], 16, 2);
    g.strokeStyle = 'rgba(40,40,36,0.7)'; g.lineWidth = 1.5; g.strokeRect(0.5, 0.5, w - 1, h - 1);
    blotches(g, w, h, 18, [80, 70, 40], 0.12, 0.3, 6, 22);
    for (let i = 0; i < 40; i++) { g.fillStyle = 'rgba(30,30,26,0.4)'; g.fillRect(rnd() * w, rnd() * h, 1, 1); }
  },
  wallpaper(g, w, h) { // child's room: faded blue stripes + small stars
    g.fillStyle = rgb(196, 190, 150); g.fillRect(0, 0, w, h);
    for (let x = 0; x < w; x += 16) { g.fillStyle = 'rgba(120,150,170,0.45)'; g.fillRect(x, 0, 8, h); }
    for (let i = 0; i < 18; i++) { g.fillStyle = 'rgba(180,120,70,0.7)'; const x = rnd() * w, y = rnd() * h; g.fillRect(x, y, 2, 2); g.fillRect(x - 1, y + 1, 4, 1); }
    fillNoiseOver(g, w, h, 12); blotches(g, w, h, 10, [110, 90, 60], 0.06, 0.16, 6, 16);
  },
  carpet(g, w, h) { fillNoise(g, w, h, [96, 64, 62], 30, 2); blotches(g, w, h, 10, [50, 30, 30], 0.15, 0.3, 4, 12); },
  linoleum(g, w, h) {
    fillNoise(g, w, h, [128, 120, 88], 14, 2); blotches(g, w, h, 24, [60, 56, 40], 0.12, 0.3, 5, 16);
    g.strokeStyle = 'rgba(40,36,24,0.6)'; for (let i = 0; i <= 4; i++) { g.beginPath(); g.moveTo(i * w / 4, 0); g.lineTo(i * w / 4, h); g.stroke(); g.beginPath(); g.moveTo(0, i * h / 4); g.lineTo(w, i * h / 4); g.stroke(); }
  },
  mud(g, w, h) {
    fillNoise(g, w, h, [62, 50, 38], 26, 2);
    blotches(g, w, h, 40, [30, 24, 16], 0.2, 0.5, 4, 16);
    blotches(g, w, h, 20, [90, 100, 110], 0.15, 0.3, 4, 12); // puddles
    for (let i = 0; i < 30; i++) { g.fillStyle = 'rgba(100,90,70,0.5)'; g.fillRect(rnd() * w, rnd() * h, 2, 2); }
  },
  grass(g, w, h) {
    fillNoise(g, w, h, [38, 52, 32], 24, 2);
    blotches(g, w, h, 30, [20, 30, 18], 0.2, 0.4, 4, 14);
    for (let i = 0; i < 80; i++) { g.fillStyle = `rgba(${rr(40, 70)},${rr(70, 100)},${rr(30, 50)},0.7)`; g.fillRect(rnd() * w, rnd() * h, 1, rr(2, 6)); }
  },
  bark(g, w, h) {
    fillNoise(g, w, h, [48, 38, 30], 20, 2);
    for (let x = 0; x < w; x += 6) { g.fillStyle = `rgba(14,10,8,${rr(0.3, 0.7)})`; g.fillRect(x + rr(-1, 1), 0, rr(1, 3), h); }
  },
  foliage(g, w, h) {
    fillNoise(g, w, h, [26, 40, 28], 24, 2);
    blotches(g, w, h, 40, [14, 24, 16], 0.3, 0.6, 3, 10);
    blotches(g, w, h, 20, [50, 66, 40], 0.2, 0.4, 2, 8);
  },
  asphalt(g, w, h) {
    fillNoise(g, w, h, [54, 54, 52], 22, 2);
    blotches(g, w, h, 20, [30, 30, 30], 0.2, 0.4, 5, 18);
    cracks(g, w, h, 5, [20, 20, 20]);
    blotches(g, w, h, 12, [90, 100, 110], 0.12, 0.25, 5, 14);
  },
  paper(g, w, h) {
    g.fillStyle = rgb(214, 206, 180); g.fillRect(0, 0, w, h);
    fillNoiseOver(g, w, h, 12);
    g.fillStyle = 'rgba(40,36,30,0.6)'; for (let y = 8; y < h - 6; y += 6) g.fillRect(6, y, rr(w * 0.4, w - 14), 2);
    blotches(g, w, h, 6, [150, 120, 70], 0.15, 0.3, 4, 14);
  },
  fabric(g, w, h) { fillNoise(g, w, h, [92, 98, 88], 22, 2); },
  carPaint(g, w, h) { // clean metallic paint: fine flake, a soft sheen band, no rust
    fillNoise(g, w, h, [176, 178, 180], 7, 1);
    for (let y = 0; y < h; y++) { const k = Math.exp(-Math.pow((y - h * 0.35) / (h * 0.18), 2)); if (k > 0.05) { g.fillStyle = `rgba(255,255,255,${(k * 0.08).toFixed(3)})`; g.fillRect(0, y, w, 1); } }
  },
  white(g, w, h) { fillNoise(g, w, h, [190, 190, 184], 14, 2); blotches(g, w, h, 12, [140, 130, 100], 0.1, 0.25, 5, 16); },
  skin(g, w, h) { fillNoise(g, w, h, [180, 140, 118], 14, 2); },
  black(g, w, h) { fillNoise(g, w, h, [14, 14, 14], 8, 2); },
  plastic(g, w, h) { fillNoise(g, w, h, [150, 146, 128], 14, 2); blotches(g, w, h, 8, [90, 80, 60], 0.1, 0.25, 4, 12); },
  bed(g, w, h) { fillNoise(g, w, h, [160, 160, 150], 14, 2); blotches(g, w, h, 14, [110, 100, 80], 0.1, 0.3, 4, 16); },
  childBed(g, w, h) { fillNoise(g, w, h, [70, 110, 160], 14, 2); for (let x = 0; x < w; x += 12) { g.fillStyle = 'rgba(230,220,200,0.5)'; g.fillRect(x, 0, 4, h); } },
  glassDirty(g, w, h) { g.fillStyle = 'rgb(120,150,150)'; g.fillRect(0, 0, w, h); streaks(g, w, h, 20, [200, 210, 210], 0.3, 60); blotches(g, w, h, 12, [60, 70, 70], 0.2, 0.4, 5, 14); },
};
// lighten / darken each 2x2 cell a little: the noise is written into a separate layer and drawn over the canvas (reading the
// canvas back with getImageData stalls on GPU-backed canvases: that was most of the time spent building an area)
let _nz = null;
function fillNoiseOver(g, w, h, amp) {
  if (!_nz || _nz.width < w || _nz.height < h) _nz = canvas(Math.max(w, _nz ? _nz.width : 0), Math.max(h, _nz ? _nz.height : 0));
  const nx = _nz.getContext('2d'), im = nx.createImageData(w, h), d = im.data;
  for (let y = 0; y < h; y += 2) for (let x = 0; x < w; x += 2) {
    const n = (rnd() - 0.5) * amp, v = n > 0 ? 255 : 0, al = Math.round(Math.abs(n));
    for (let yy = y; yy < Math.min(h, y + 2); yy++) for (let xx = x; xx < Math.min(w, x + 2); xx++) { const i = (yy * w + xx) * 4; d[i] = d[i + 1] = d[i + 2] = v; d[i + 3] = al; }
  }
  nx.putImageData(im, 0, 0); g.drawImage(_nz, 0, 0, w, h, 0, 0, w, h);
}

const sizes = { tileCheck: 128, tileWhite: 128, tileFloorGreen: 128, paintGreen: 256, paintBeige: 256, concrete: 256, concreteDark: 256, mud: 256, asphalt: 256, wallpaper: 128, metal: 128, metalDark: 128, rust: 128 };
const texCache = {};
export const texCacheRef = () => texCache;
export function tex(name, rx = 1, ry = 1) {
  const key = name;
  if (!texCache[key]) {
    const s = sizes[name] || 128;
    const c = canvas(s, s), g = c.getContext('2d');
    seed(name.split('').reduce((a, ch) => a * 31 + ch.charCodeAt(0), 7));
    (painters[name] || painters.concrete)(g, s, s);
    const t = new THREE.CanvasTexture(c);
    // sharp texels up close (nearest magnification), but mipmapped minification: without it, high-contrast patterns such as
    // the checker floor shimmer and moiré in the distance at the low internal resolution
    t.magFilter = THREE.NearestFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true;
    t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 1;
    texCache[key] = t;
  }
  return texCache[key];
}

// ---------- canvas text/label textures (English signage, tape labels, documents) ----------
export function labelTex(lines, { w = 128, h = 64, bg = '#d8d2b8', fg = '#1a1a18', font = 'bold 14px Courier New', border = null, size = 14, align = 'center', rot = 0, stripes = null, spread = false } = {}) {
  const c = canvas(w, h), g = c.getContext('2d');
  g.fillStyle = bg; g.fillRect(0, 0, w, h);
  seed(lines.join('').length * 17 + w);
  fillNoiseOver(g, w, h, 10);
  if (stripes) { g.fillStyle = stripes; for (let x = -h; x < w; x += 16) { g.save(); g.translate(x, 0); g.transform(1, 0, -0.6, 1, 0, 0); g.fillRect(0, 0, 7, 5); g.fillRect(0, h - 5, 7, 5); g.restore(); } }
  if (border) { g.strokeStyle = border; g.lineWidth = 3; g.strokeRect(2, 2, w - 4, h - 4); }
  g.fillStyle = fg; g.font = font.replace(/\d+px/, size + 'px'); g.textBaseline = 'middle'; g.textAlign = align;
  const lh = size * 1.25, y0 = h / 2 - ((lines.length - 1) * lh) / 2;
  // every line fits inside the label: a line that is too wide is set in a smaller size instead of running off the edge
  lines.forEach((t, i) => {
    let sz = size; g.font = font.replace(/\d+px/, sz + 'px'); while (sz > 6 && g.measureText(t).width > w - 10) { sz--; g.font = font.replace(/\d+px/, sz + 'px'); }
    const y = spread && lines.length > 1 ? h * 0.2 + (h * 0.6) * i / (lines.length - 1) : y0 + i * lh;
    g.fillText(t, align === 'center' ? w / 2 : 6, y);
  });
  // sharp texels up close; from farther away the mip levels keep letters whole instead of skipping texel rows at random
  const t = new THREE.CanvasTexture(c); t.magFilter = THREE.NearestFilter; t.minFilter = THREE.NearestMipmapLinearFilter; t.generateMipmaps = true; t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

// ---------- depth layers (z-fighting) ----------
// Walls, floors and ceilings draw at their true depth; props a few depth steps nearer; small details (labels, paper, glowing
// tubes) nearer still. When a prop face lies exactly on a wall/floor/other surface, the nearer layer always wins instead of
// the two flickering through each other. A constant offset of a few units is far too small to show props through walls.
const ARCH = new Set(['concrete', 'concreteDark', 'paintGreen', 'paintBeige', 'plaster', 'tileCheck', 'tileWhite', 'tileFloorGreen', 'floorWood', 'ceiling', 'wallpaper', 'carpet', 'linoleum', 'mud', 'grass', 'asphalt']);
const DETAIL = new Set(['label', 'paper', 'black']);
export function depthLayer(m, name) {
  const L = ARCH.has(name) ? 0 : DETAIL.has(name) || name.startsWith('glow') ? 2 : 1;
  m.userData.layer = L; if (L) { m.polygonOffset = true; m.polygonOffsetFactor = 0; m.polygonOffsetUnits = -4 * L; }
  return m;
}
// ---------- materials with vertex snapping ----------
// Architecture (walls, floors, ceilings, ground) also gets world-space grime: a broad, never-repeating tone variation,
// irregular stains and, on walls, water streaks running down. The small tiled textures alone repeat the same dirt every
// metre; laid over them, no two metres of wall or floor look alike.
const GRIME_GLSL = `
varying vec3 vGW; varying vec3 vGN; uniform float uGrime;
float gH(vec3 p) { p = fract(p * 0.3183099 + 0.1); p *= 17.0; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
float gN(vec3 x) { vec3 i = floor(x), f = fract(x); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(mix(gH(i), gH(i + vec3(1, 0, 0)), f.x), mix(gH(i + vec3(0, 1, 0)), gH(i + vec3(1, 1, 0)), f.x), f.y),
             mix(mix(gH(i + vec3(0, 0, 1)), gH(i + vec3(1, 0, 1)), f.x), mix(gH(i + vec3(0, 1, 1)), gH(i + vec3(1, 1, 1)), f.x), f.y), f.z); }
`;
const GRIME_APPLY = `
  { vec3 p = vGW; float up = abs(vGN.y);
    float big = gN(p * 0.21) * 0.6 + gN(p * 0.67 + 5.3) * 0.4;
    vec3 c = diffuseColor.rgb * mix(0.8, 1.1, big);
    float st = gN(p * 1.15 + 7.1) * 0.55 + gN(p * 2.9 + 1.7) * 0.3 + gN(p * 7.3) * 0.15;
    float stain = smoothstep(0.56, 0.8, st) * (0.2 + 0.45 * gN(p * 0.33 + 3.0));
    float hz = abs(vGN.x) > abs(vGN.z) ? p.z : p.x;
    float wall = 1.0 - smoothstep(0.3, 0.6, up);
    float drip = smoothstep(0.6, 0.92, gN(vec3(hz * 7.0, p.y * 0.45, 0.5))) * smoothstep(0.35, 0.75, gN(vec3(hz * 0.6, p.y * 0.25, 9.0)));
    float k = clamp(stain + wall * drip * 0.7, 0.0, 0.8) * uGrime;
    c = mix(c, c * vec3(0.55, 0.47, 0.36), k);
    diffuseColor.rgb = c; }
`;
function snapPatch(mat, strength = 1, grime = 0) {
  mat.onBeforeCompile = (shader) => {
    shader.uniforms.uSnap = snapUniform;
    let vs = shader.vertexShader.replace(
      '#include <project_vertex>',
      `#include <project_vertex>
       if (uSnap.x > 0.5) { vec4 sp = gl_Position; vec2 ndc = sp.xy / sp.w; vec2 grid = uSnap * 0.5; ndc = floor(ndc * grid + 0.5) / grid; gl_Position.xy = ndc * sp.w; }`
    );
    if (grime > 0) {
      shader.uniforms.uGrime = { value: grime };
      vs = 'varying vec3 vGW; varying vec3 vGN;\n' + vs.replace('#include <project_vertex>', `#include <project_vertex>
       { vec4 gw = vec4(transformed, 1.0);
#ifdef USE_INSTANCING
         gw = instanceMatrix * gw;
#endif
         gw = modelMatrix * gw; vGW = gw.xyz; vGN = normalize(mat3(modelMatrix) * objectNormal); }`);
      shader.fragmentShader = GRIME_GLSL + shader.fragmentShader.replace('#include <map_fragment>', '#include <map_fragment>\n' + GRIME_APPLY);
    }
    shader.vertexShader = 'uniform vec2 uSnap;\n' + vs;
  };
  mat.customProgramCacheKey = () => (grime > 0 ? 'snapGrime' : 'snap');
  return mat;
}
// how much world grime each architectural surface takes (the child's room stays clean)
const GRIME_K = { wallpaper: 0, carpet: 0.5, floorWood: 0.6, grass: 0.5, mud: 0.6, asphalt: 0.8, ceiling: 0.8 };
const matCache = {};
export const matCacheRef = () => matCache;
export function mat(name, opts = {}) {
  const key = name + JSON.stringify(opts);
  if (matCache[key]) return matCache[key];
  const m = new THREE.MeshLambertMaterial({
    map: name ? tex(name) : null,
    color: opts.color ?? 0xffffff,
    emissive: opts.emissive ?? 0x000000,
    emissiveIntensity: opts.ei ?? 1,
    side: opts.side ?? THREE.FrontSide,
    transparent: !!opts.transparent, opacity: opts.opacity ?? 1,
    fog: opts.fog !== false,
  });
  if (opts.alphaTest) m.alphaTest = opts.alphaTest;
  snapPatch(m, 1, ARCH.has(name) && !opts.clean ? (GRIME_K[name] ?? 1) : 0); m.userData.name = name || 'plain'; depthLayer(m, m.userData.name);
  matCache[key] = m;
  return m;
}
export function flat(color, opts = {}) {
  const key = 'flat' + color + JSON.stringify(opts);
  if (matCache[key]) return matCache[key];
  const m = new THREE.MeshLambertMaterial({ color, emissive: opts.emissive ?? 0, side: opts.side ?? THREE.FrontSide, transparent: !!opts.transparent, opacity: opts.opacity ?? 1, fog: opts.fog !== false });
  snapPatch(m); m.userData.name = 'flat#' + color.toString(16); depthLayer(m, m.userData.name); matCache[key] = m; return m;
}
export function glow(color, ei = 1) {
  const key = 'glow' + color + ei;
  if (matCache[key]) return matCache[key];
  const m = new THREE.MeshBasicMaterial({ color });
  m.color.multiplyScalar(ei); m.userData.name = 'glow#' + color.toString(16); depthLayer(m, 'glow'); matCache[key] = m; return m;
}
// vertex-coloured material (small clutter built by world/clutter.js: one material for hundreds of differently coloured parts)
export function vcolMat(key, map = null, opts = {}) {
  const k = 'vcol' + key; if (matCache[k]) return matCache[k];
  const m = new THREE.MeshLambertMaterial({ map, vertexColors: true, transparent: !!opts.transparent, opacity: opts.opacity ?? 1, depthWrite: opts.depthWrite ?? !opts.transparent, side: opts.side ?? THREE.FrontSide });
  snapPatch(m); m.userData.name = 'vcol-' + key; depthLayer(m, 'vcol'); matCache[k] = m; return m;
}
// a material for a canvas texture of its own (car lenses, grilles, upholstery): same vertex snap as everything else
export function canvasMat(map, opts = {}) { const m = new THREE.MeshLambertMaterial({ map, color: opts.color ?? 0xffffff, side: opts.side ?? THREE.FrontSide }); snapPatch(m); m.userData.name = 'canvas'; depthLayer(m, 'canvas'); return m; }
export function labelMat(t, opts = {}) {
  const m = new THREE.MeshLambertMaterial({ map: t, emissive: opts.emissive ?? 0x000000, emissiveMap: opts.emissive ? t : null });
  snapPatch(m); m.userData.name = 'label'; depthLayer(m, 'label'); return m;
}

// geometry with world-scaled UVs (texel = metres per texture repeat)
const geoCache = {};
export function boxGeo(w, h, d, texel = 2) {
  const key = [w, h, d, texel].map((v) => +v.toFixed(3)).join('|');
  if (geoCache[key]) return geoCache[key];
  const g = new THREE.BoxGeometry(w, h, d);
  const uv = g.attributes.uv;
  // face order: +x, -x, +y, -y, +z, -z ; each 4 verts
  const dims = [[d, h], [d, h], [w, d], [w, d], [w, h], [w, h]];
  for (let f = 0; f < 6; f++) for (let v = 0; v < 4; v++) {
    const i = f * 4 + v; uv.setXY(i, uv.getX(i) * dims[f][0] / texel, uv.getY(i) * dims[f][1] / texel);
  }
  geoCache[key] = g; return g;
}
export function planeGeo(w, d, texel = 2) {
  const key = 'p' + [w, d, texel].join('|');
  if (geoCache[key]) return geoCache[key];
  const g = new THREE.PlaneGeometry(w, d); g.rotateX(-Math.PI / 2);
  const uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * w / texel, uv.getY(i) * d / texel);
  geoCache[key] = g; return g;
}
