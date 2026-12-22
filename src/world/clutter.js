// Small, detailed things that fill drawers, lockers and cupboard shelves: labelled jars and cans, clear plastic boxes with
// screws and fuses inside, film cans, cassette cases, pill bottles, coats on hooks, boots, hard hats, magazines... Every
// container gets its own mix (by the room it stands in, a "mood" and a seed), so no two drawers look alike.
// Cost: every part is written into one vertex-coloured geometry that shares a single label atlas, so a whole container's
// contents are at most two meshes (opaque + clear plastic/glass). Drawer and locker contents are hidden while shut.
import * as THREE from 'three';
import { vcolMat } from '../engine/textures.js';

const TAU = Math.PI * 2;
export const rng = (seed) => { let s = (Math.abs(Math.floor(seed)) % 2147483646) + 1; return () => { s = (s * 16807) % 2147483647; return s / 2147483647; }; };
let SEQ = 1;
export const runSeed = { v: Math.floor(Math.random() * 1e6) }; // set from the save (main.js) so a resumed game keeps the same contents
export const nextRng = () => rng(runSeed.v * 31 + (SEQ++) * 7919);
const pick = (a, r) => a[Math.floor(r() * a.length) % a.length];
const tint = (hex, r, a = 0.12) => { const c = new THREE.Color(hex), k = 1 + (r() - 0.5) * 2 * a; c.r = Math.min(1, c.r * k); c.g = Math.min(1, c.g * k); c.b = Math.min(1, c.b * k); return c.getHex(); };

// ============================ the label atlas ============================
// cells of 128×42 px; [lines, background, ink, (kind)]
const LABELS = {
  clips: [['PAPER CLIPS', 'No.1 — 100'], '#d8d0b0', '#203060'], staples: [['STAPLES', '5000 — 1/4"'], '#c8d0d8', '#202838'],
  fuses: [['FUSES', '15 AMP — 25'], '#d8b030', '#201810'], screws: [['WOOD SCREWS', '#8 x 1"'], '#c8b898', '#202020'],
  bulbs: [['LAMP 60W', 'INSIDE FROST'], '#e8e0c0', '#a02010'], batt: [['ALKALINE', 'SIZE D'], '#202020', '#e0b030'],
  aspirin: [['ASPIRIN', '325 mg — 100'], '#f0ece0', '#b02020'], saline: [['SODIUM CHLORIDE', '0.9% 500 ml'], '#e8f0f0', '#204080'],
  iodine: [['POVIDONE-IODINE', '10% SOLUTION'], '#5a2a12', '#f0e0c0'], ethanol: [['ETHYL ALCOHOL', '70% — FLAMMABLE'], '#e8e8e0', '#a01010'],
  gauze: [['STERILE GAUZE', '4 x 4 in. — 50'], '#f0f0f0', '#205090'], gloves: [['LATEX GLOVES', 'MEDIUM — 100'], '#e0e8f0', '#203070'],
  syringe: [['SYRINGES 5 cc', 'STERILE — 20'], '#f0f0e8', '#206030'], rx1: [['STATION 09 PHARMACY', 'DIAZEPAM 5 mg'], '#f4f0e0', '#202020'],
  rx2: [['Rx 4471 — 09-D', 'HALOPERIDOL 2 mg'], '#f4f0e0', '#202020'], rx3: [['Rx 3302', 'CHLORAL HYDRATE'], '#f4f0e0', '#202020'],
  ampoule: [['AMPOULES 2 ml', 'DO NOT FREEZE'], '#e8e0d0', '#802020'], specimen: [['SPECIMEN', '09-114 / NOV 86'], '#f0f0e0', '#202020'],
  specimen2: [['TISSUE', 'SUBJ. 21 — FIXED'], '#f0f0e0', '#202020'], film: [['35mm FILM', 'ISO 400 — 36'], '#e0a020', '#201010'],
  microfilm: [['MICROFILM', 'ROLL 221'], '#c8c0a8', '#202020'], negatives: [['NEGATIVES', 'DO NOT BEND'], '#d8c8a0', '#602010'],
  reel: [['AUDIO REEL', 'SUBJ. 34 — 7 IPS'], '#e0d8c0', '#202020'], reel2: [['TAPE 1/4"', 'COPY B — 1800 ft'], '#d0c8b0', '#202060'],
  vhs: [['T-120', 'CAM 3 — LAB B'], '#e8e8e0', '#202020'], vhs2: [['T-120', 'SESSION 12'], '#e8e8e0', '#202020'],
  cass: [['C-60', 'MEMO — DR. HALE'], '#f0ece0', '#203080'], cass2: [['C-90', 'BRIEFING'], '#f0d880', '#202020'],
  floppy: [['DATA DISK', 'BACKUP 3 / 86'], '#f0f0e8', '#202020'], cards: [['INDEX CARDS', '3 x 5 RULED'], '#e8e0c8', '#a02020'],
  coffee: [['COFFEE', 'GROUND — 1 lb'], '#203a6a', '#e8d8a0'], beans: [['BAKED BEANS', ''], '#c04020', '#f8f0d0'],
  soup: [['TOMATO SOUP', 'CONDENSED'], '#c02a20', '#f8f0e0'], peaches: [['PEACHES', 'IN HEAVY SYRUP'], '#e09030', '#402010'],
  sugar: [['SUGAR', ''], '#f0f0f0', '#2040a0'], cereal: [['CORN FLAKES', 'FORTIFIED'], '#e8c030', '#a02020'],
  cola: [['COLA', ''], '#a01818', '#f0f0f0'], cig: [['FILTER KINGS', '20 CIGARETTES'], '#f0f0e8', '#b02020'],
  matches: [['SAFETY', 'MATCHES'], '#c03020', '#f0e0a0'], mag1: [['WEEKLY', 'THE COLD WAR'], '#c83020', '#ffffff'],
  mag2: [['HOME & GARDEN', 'SPRING 1986'], '#3a7a4a', '#ffffff'], mag3: [['CAR & DRIVER', 'MAY 1986'], '#202020', '#e8c020'],
  mag4: [['SCIENCE', 'DIGEST'], '#2050a0', '#ffffff'], confid: [['CONFIDENTIAL', 'STATION 09'], '#e8e0c8', '#b02020'],
  payroll: [['PAYROLL', 'NOV 1986'], '#e0d8c0', '#202020'], memo: [['MEMO', 'INTERNAL ONLY'], '#e8e4d8', '#202020'],
  prop: [['STATION 09', 'PROPERTY OF U.S.G.'], '#e0d8c0', '#202020'], name1: [['DR. R. HALE', ''], '#f0f0f0', '#203080'],
  name2: [['M. ORTIZ, R.N.', ''], '#f0f0f0', '#203080'], name3: [['SGT. T. BRENNAN', ''], '#d8c890', '#202020'],
  name4: [['DR. A. KESSLER', ''], '#f0f0f0', '#203080'], etape: [['ELECTRICAL', 'TAPE 3/4"'], '#202020', '#e0e0e0'],
  spray: [['LUBRICANT', 'PENETRATING OIL'], '#d0a020', '#202020'], shave: [['SHAVE', 'CREAM'], '#e8e8f0', '#2040a0'],
  soap: [['SOAP', 'UNSCENTED'], '#f0e8d8', '#405060'], vitc: [['VITAMIN C', '500 mg'], '#f0a020', '#ffffff'],
  whisky: [['KENTUCKY', 'BOURBON'], '#f0e0b0', '#602010'], crayons: [['CRAYONS', '24 COLORS'], '#e8c020', '#202060'],
  tea: [['TEA', '48 BAGS'], '#2a6a3a', '#f0e8c0'], eyedrop: [['EYE DROPS', '15 ml'], '#f0f0f8', '#2060a0'],
  thermo: [['CLINICAL', 'THERMOMETER'], '#f0f0f0', '#202020'], reserved: [['RESERVED', 'LEVEL 4'], '#e0c020', '#202020'],
  sample: [['SAMPLE', 'KEEP COLD'], '#e8f0f0', '#2050a0'], dict: [['DICTATION', 'MEMO 12'], '#f0f0e0', '#a02020'],
  lunch: [['', ''], '#a03020', '#ffffff', 'stripes'], keys: [['', ''], '#202020', '#c0c0b8', 'keys'], grill: [['', ''], '#1a1a1a', '#5a5a58', 'grill'],
  lined: [['', ''], '#ece8dc', '#8090b0', 'lined'], typed: [['', ''], '#ece8dc', '#303030', 'typed'], photo1: [['', ''], '#e8e0d0', '#000', 'photo1'],
  photo2: [['', ''], '#e8e0d0', '#000', 'photo2'], pinup: [['', ''], '#e0d8c8', '#000', 'pinup'], cal: [['NOVEMBER', '1986'], '#f0ece0', '#a02020', 'cal'],
  chart: [['', ''], '#e8e8e0', '#304060', 'chart'], tabs: [['', ''], '#e8e0c8', '#000', 'tabs'], cardedge: [['', ''], '#e8e4d8', '#b0a890', 'cardedge'],
};
const CW = 128, CH = 42, AW = 1024, AH = 1024, COLS = AW / CW;
let atlas = null; const CELL = {}; let WHITE = [0, 0];
function paintCell(g, x, y, [lines, bg, fg, kind], r) {
  g.fillStyle = bg; g.fillRect(x, y, CW, CH);
  const ix = x + 3, iy = y + 3, iw = CW - 6, ih = CH - 6;
  if (kind === 'keys') { for (let row = 0; row < 4; row++) for (let c = 0; c < 4; c++) { g.fillStyle = c === 3 ? '#a04020' : row === 0 ? '#5a5a58' : '#c8c4b8'; g.fillRect(ix + 4 + c * 30, iy + 2 + row * 9, 24, 7); } return; }
  if (kind === 'grill') { g.fillStyle = fg; for (let yy = iy + 2; yy < iy + ih - 2; yy += 4) for (let xx = ix + 2; xx < ix + iw - 2; xx += 4) g.fillRect(xx, yy, 2, 2); return; }
  if (kind === 'lined' || kind === 'typed') { g.strokeStyle = kind === 'lined' ? '#90a0c0' : '#40404040'; g.fillStyle = fg; for (let yy = iy + 4; yy < iy + ih; yy += 4) { if (kind === 'lined') g.fillRect(ix, yy, iw, 1); else { let xx = ix + 6; while (xx < ix + iw - 10) { const w = 4 + r() * 14; g.fillRect(xx, yy, w, 1.4); xx += w + 3; } } } if (kind === 'lined') { g.fillStyle = '#c04040'; g.fillRect(ix + 14, iy, 1, ih); } return; }
  if (kind === 'stripes') { g.fillStyle = '#f0e8d0'; for (let i = 0; i < 4; i++) g.fillRect(ix, iy + 4 + i * 9, iw, 3); return; }
  if (kind === 'photo1' || kind === 'photo2' || kind === 'pinup') { // tiny snapshots: sky, ground, one or two people
    const sky = kind === 'photo2' ? '#7aa0c8' : kind === 'pinup' ? '#d89060' : '#b0a888', gnd = kind === 'photo2' ? '#d8c898' : kind === 'pinup' ? '#a05a40' : '#6a7a4a';
    g.fillStyle = sky; g.fillRect(ix, iy, iw, ih * 0.6); g.fillStyle = gnd; g.fillRect(ix, iy + ih * 0.6, iw, ih * 0.4);
    const ppl = kind === 'pinup' ? [[0.5, '#e0b090']] : kind === 'photo2' ? [[0.4, '#c09070'], [0.6, '#d0a080']] : [[0.35, '#c09070'], [0.55, '#d0a080'], [0.7, '#c8a088']];
    for (const [px, sk] of ppl) { const cx = ix + iw * px; g.fillStyle = sk; g.beginPath(); g.arc(cx, iy + ih * 0.32, 3.5, 0, TAU); g.fill(); g.fillStyle = pick(['#3a4a7a', '#7a2a2a', '#e0e0d8', '#4a6a3a'], r); g.fillRect(cx - 4, iy + ih * 0.42, 8, ih * 0.5); }
    return;
  }
  if (kind === 'chart') { g.fillStyle = fg; g.font = 'bold 8px monospace'; g.fillText('TEMP  PULSE  BP', ix + 4, iy + 9); g.strokeStyle = '#a02020'; g.beginPath(); for (let i = 0; i < 12; i++) g.lineTo(ix + 6 + i * 10, iy + 26 + Math.sin(i * 1.7) * 6 + r() * 4); g.stroke(); return; }
  if (kind === 'tabs') { for (let i = 0; i < 8; i++) { g.fillStyle = pick(['#c04040', '#4060a0', '#40a060', '#d0b030', '#e8e0c8'], r); g.fillRect(ix + i * 15, iy + (i % 2) * 6, 12, ih - 6); } return; }
  if (kind === 'cardedge') { for (let xx = ix; xx < ix + iw; xx += 2) { g.fillStyle = r() < 0.12 ? pick(['#c04040', '#4060a0', '#d0b030'], r) : (xx / 2) % 2 ? '#e8e4d8' : '#c8c0b0'; g.fillRect(xx, iy, 2, ih); } return; }
  if (kind === 'cal') { g.fillStyle = fg; g.font = 'bold 9px monospace'; g.textAlign = 'center'; g.fillText('NOVEMBER 1986', x + CW / 2, iy + 9); g.fillStyle = '#404040'; for (let i = 0; i < 28; i++) g.fillRect(ix + 8 + (i % 7) * 16, iy + 14 + Math.floor(i / 7) * 6, 10, 3); g.strokeStyle = '#c02020'; g.strokeRect(ix + 8 + 2 * 16 - 2, iy + 14 + 2 * 6 - 2, 14, 7); return; }
  // printed label: one or two lines, each set as large as it fits
  g.fillStyle = fg; g.textAlign = 'center'; g.textBaseline = 'middle';
  const L = lines.filter((t) => t); const lh = L.length > 1 ? ih / 2 : ih;
  L.forEach((t, i) => { let sz = i === 0 ? 16 : 12; g.font = `bold ${sz}px "Courier New", monospace`; while (sz > 7 && g.measureText(t).width > iw - 4) { sz--; g.font = `bold ${sz}px "Courier New", monospace`; } g.fillText(t, x + CW / 2, iy + lh * (i + 0.5) + (L.length === 1 ? 0 : i === 0 ? 1 : -1)); });
  g.textAlign = 'left'; g.textBaseline = 'alphabetic';
}
function getAtlas() {
  if (atlas) return atlas;
  const c = document.createElement('canvas'); c.width = AW; c.height = AH; const g = c.getContext('2d'); const r = rng(909);
  g.fillStyle = '#ffffff'; g.fillRect(0, 0, AW, AH);
  WHITE = [4 / AW, 1 - 4 / AH]; // the top-left corner stays white: faces without a label sample it
  let i = 1; for (const [k, spec] of Object.entries(LABELS)) { const x = (i % COLS) * CW, y = Math.floor(i / COLS) * CH; paintCell(g, x, y, spec, r);
    // grime
    for (let n = 0; n < 6; n++) { g.fillStyle = `rgba(90,70,40,${0.04 + r() * 0.08})`; g.beginPath(); g.arc(x + r() * CW, y + r() * CH, 2 + r() * 6, 0, TAU); g.fill(); }
    const m = 3; CELL[k] = [(x + m) / AW, 1 - (y + CH - m) / AH, (x + CW - m) / AW, 1 - (y + m) / AH]; i++; }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.magFilter = THREE.NearestFilter; t.minFilter = THREE.NearestMipmapLinearFilter; t.generateMipmaps = true;
  atlas = t; return t;
}
export const OPAQUE = () => vcolMat('clutter', getAtlas());
export const CLEAR = () => vcolMat('clutterClear', null, { transparent: true, opacity: 0.34 });
export function warmClutter() { OPAQUE(); CLEAR(); }

// ============================ the kit: primitives into one geometry ============================
const FACE = ['px', 'nx', 'py', 'ny', 'pz', 'nz'];
const _c = new THREE.Color(), _p = new THREE.Vector3(), _q = new THREE.Quaternion(), _e = new THREE.Euler(), _s = new THREE.Vector3(1, 1, 1), _L = new THREE.Matrix4();
export class Kit {
  constructor() { this.op = []; this.cl = []; this.M = new THREE.Matrix4(); this.n = 0; }
  at(x, y, z, ry = 0, rx = 0, rz = 0) { this.M.compose(_p.set(x, y, z), _q.setFromEuler(_e.set(rx, ry, rz, 'YXZ')), _s); return this; }
  // run fn with an extra transform on top of the current one (a part of an item that is itself tilted)
  sub(x, y, z, ry, rx, rz, fn) { const keep = this.M.clone(); this.M.multiply(_L.compose(_p.set(x, y, z), _q.setFromEuler(_e.set(rx || 0, ry || 0, rz || 0, 'YXZ')), _s)); fn(); this.M.copy(keep); }
  _fin(g, x, y, z, o, list) {
    for (const n of Object.keys(g.attributes)) if (n !== 'position' && n !== 'normal' && n !== 'uv' && n !== 'color') g.deleteAttribute(n);
    g.clearGroups(); g.applyMatrix4(_L.compose(_p.set(x, y, z), _q.setFromEuler(_e.set(o.rx || 0, o.ry || 0, o.rz || 0, 'YXZ')), _s)); g.applyMatrix4(this.M); list.push(g); this.n++;
  }
  _paint(g, from, to, col, lab) { // vertices [from, to): the label's cell (white tint) or the plain colour on the white corner
    const uv = g.attributes.uv, C = g.attributes.color.array; const R = lab && CELL[lab];
    if (R) { for (let v = from; v < to; v++) { uv.setXY(v, R[0] + uv.getX(v) * (R[2] - R[0]), R[1] + uv.getY(v) * (R[3] - R[1])); C[v * 3] = C[v * 3 + 1] = C[v * 3 + 2] = 1; } return; }
    _c.set(col); for (let v = from; v < to; v++) { uv.setXY(v, WHITE[0], WHITE[1]); C[v * 3] = _c.r; C[v * 3 + 1] = _c.g; C[v * 3 + 2] = _c.b; }
  }
  box(w, h, d, x, y, z, col, o = {}) {
    getAtlas(); const g = new THREE.BoxGeometry(w, h, d).toNonIndexed(); g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(g.attributes.position.count * 3), 3));
    for (let f = 0; f < 6; f++) this._paint(g, f * 6, f * 6 + 6, col, o.lab && (typeof o.lab === 'string' ? (f === 4 ? o.lab : null) : o.lab[FACE[f]]));
    this._fin(g, x, y, z, o, o.clear ? this.cl : this.op); return this;
  }
  cyl(r, h, x, y, z, col, o = {}) { // o.lab wraps the side; o.cap = cap colour; o.open = no caps
    getAtlas(); const g0 = new THREE.CylinderGeometry(o.rt ?? r, o.rb ?? r, h, o.seg ?? 10, 1, !!o.open), side = g0.groups[0].count; const g = g0.toNonIndexed();
    g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(g.attributes.position.count * 3), 3));
    this._paint(g, 0, side, col, o.lab); if (g.attributes.position.count > side) this._paint(g, side, g.attributes.position.count, o.cap ?? col, null);
    this._fin(g, x, y, z, o, o.clear ? this.cl : this.op); return this;
  }
  dome(r, x, y, z, col, o = {}) { getAtlas(); const g = new THREE.SphereGeometry(r, o.seg ?? 10, 5, 0, TAU, 0, o.theta ?? Math.PI / 2).toNonIndexed(); g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(g.attributes.position.count * 3), 3)); this._paint(g, 0, g.attributes.position.count, col, null); if (o.sy) g.scale(1, o.sy, 1); this._fin(g, x, y, z, o, o.clear ? this.cl : this.op); return this; }
  ring(R, t, x, y, z, col, o = {}) { getAtlas(); const g = new THREE.TorusGeometry(R, t, 4, o.seg ?? 10, o.arc ?? TAU).toNonIndexed(); g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(g.attributes.position.count * 3), 3)); this._paint(g, 0, g.attributes.position.count, col, null); this._fin(g, x, y, z, { rx: Math.PI / 2, ...o }, o.clear ? this.cl : this.op); return this; }
  // the finished contents: one opaque mesh and one clear one (no shadows: they are small and inside things)
  build(o = {}) {
    const grp = new THREE.Group(); grp.name = 'clutter';
    const mk = (list, m, ro) => { if (!list.length) return; const { mergeGeometries } = BGU; const geo = mergeGeometries(list, false); list.forEach((q) => q.dispose()); if (!geo) return; geo.computeBoundingSphere(); const mesh = new THREE.Mesh(geo, m); mesh.castShadow = !!o.cast; mesh.receiveShadow = true; mesh.renderOrder = ro; grp.add(mesh); };
    mk(this.op, OPAQUE(), 0); mk(this.cl, CLEAR(), 3); this.op = []; this.cl = []; return grp;
  }
}
import * as BGU from 'three/examples/jsm/utils/BufferGeometryUtils.js';

// ============================ the items ============================
// each: footprint w (x) × d (z), height h, built around (0, 0, 0) with its base on y = 0
const C = { black: 0x1c1c1c, dark: 0x3a3a38, steel: 0xb0b4b0, brass: 0xb89a50, white: 0xe8e8e0, paper: 0xe4dcc8, manila: 0xc8b078, kraft: 0x9a7a50, amber: 0x8a4a12, glass: 0xc8e0e0, plastic: 0xd8d8cc, red: 0xa02820, navy: 0x2a3450, olive: 0x4a5236, brown: 0x5a3a24, tan: 0xa08060 };
const IT = {};
const def = (name, w, d, h, fn, o = {}) => { IT[name] = { w, d, h, fn, ...o }; };
// --- office ---
def('stapler', 0.17, 0.045, 0.065, (k, r) => { const c = pick([0x8a1a18, 0x1c1c1c, 0xc8b898, 0x2a3a5a], r); k.box(0.17, 0.014, 0.042, 0, 0.007, 0, C.dark).box(0.155, 0.026, 0.034, 0.004, 0.034, 0, c, { rz: -0.04 }).cyl(0.009, 0.042, -0.075, 0.024, 0, C.steel, { rx: Math.PI / 2, seg: 6 }); });
def('pens', 0.15, 0.07, 0.014, (k, r) => { const n = 3 + Math.floor(r() * 3); for (let i = 0; i < n; i++) { const c = pick([0x1a2a8a, 0x1c1c1c, 0xa02020, 0xe0d8c0, 0xd8b020], r); k.cyl(0.0045, 0.14, (r() - 0.5) * 0.01, 0.005, -0.03 + i * 0.014, c, { rz: Math.PI / 2, ry: (r() - 0.5) * 0.25, seg: 6, cap: C.dark }); } });
def('stamp', 0.11, 0.075, 0.085, (k, r) => { k.box(0.09, 0.014, 0.065, -0.008, 0.007, 0, pick([0x2a3a7a, 0x1c1c1c], r)).box(0.084, 0.004, 0.06, -0.008, 0.016, 0, 0x30305a).cyl(0.012, 0.05, 0.04, 0.045, 0.01, 0x6a4a2a, { seg: 8 }).box(0.04, 0.014, 0.026, 0.04, 0.009, 0.01, C.dark).dome(0.016, 0.04, 0.069, 0.01, 0x6a4a2a, { sy: 0.8 }); });
def('cardbox', 0.15, 0.1, 0.075, (k, r) => { const c = pick([0x6a7a6a, 0x8a8a80, 0x7a5a3a], r); k.box(0.15, 0.006, 0.1, 0, 0.003, 0, c); for (const s of [-1, 1]) { k.box(0.004, 0.06, 0.1, s * 0.073, 0.033, 0, c); k.box(0.15, 0.06, 0.004, 0, 0.033, s * 0.048, c); }
  k.box(0.138, 0.052, 0.088, 0, 0.032, 0, C.paper, { lab: { py: 'cardedge' } }); k.box(0.03, 0.06, 0.088, -0.02 + r() * 0.04, 0.035, 0, pick([0xc04040, 0x4060a0, 0xd0b030], r)); });
def('clipbox', 0.1, 0.065, 0.04, (k, r) => { const bits = 7 + Math.floor(r() * 6); for (let i = 0; i < bits; i++) k.box(0.022, 0.002, 0.008, (r() - 0.5) * 0.07, 0.004 + r() * 0.012, (r() - 0.5) * 0.04, C.steel, { ry: r() * 3 }); k.box(0.1, 0.038, 0.065, 0, 0.019, 0, 0xd0e4e8, { clear: true }); k.box(0.06, 0.0015, 0.03, 0, 0.0392, 0, 0xffffff, { lab: { py: pick(['clips', 'staples'], r) } }); });
def('envelopes', 0.24, 0.12, 0.035, (k, r) => { const n = 3 + Math.floor(r() * 4); for (let i = 0; i < n; i++) k.box(0.23, 0.004, 0.105, (r() - 0.5) * 0.008, 0.002 + i * 0.0042, (r() - 0.5) * 0.006, pick([C.manila, C.paper, 0xd8ccb0], r), { ry: (r() - 0.5) * 0.04, lab: i === n - 1 && r() < 0.6 ? { py: pick(['confid', 'payroll', 'memo'], r) } : null }); k.box(0.012, n * 0.0044 + 0.004, 0.112, 0.05, n * 0.0022, 0, 0x8a3020); });
def('cassettes', 0.115, 0.075, 0.06, (k, r) => { const n = 1 + Math.floor(r() * 3); for (let i = 0; i < n; i++) { const y = 0.009 + i * 0.0175, ry = (r() - 0.5) * 0.2; k.sub(0, 0, 0, ry, 0, 0, () => { k.box(0.1, 0.012, 0.063, 0, y, 0, pick([0x1c1c1c, 0xe8e8e0, 0x2a2a3a], r), { lab: { py: pick(['cass', 'cass2', 'dict'], r) } }); k.box(0.11, 0.017, 0.07, 0, y, 0, 0xd8e4e8, { clear: true }); }); } });
def('floppies', 0.14, 0.14, 0.012, (k, r) => { const n = 2 + Math.floor(r() * 4); for (let i = 0; i < n; i++) { k.sub((r() - 0.5) * 0.008, 0, (r() - 0.5) * 0.008, (r() - 0.5) * 0.15, 0, 0, () => { k.box(0.133, 0.0018, 0.133, 0, 0.001 + i * 0.0021, 0, C.black); if (i === n - 1) k.box(0.07, 0.0006, 0.022, 0, 0.0022 + i * 0.0021, -0.045, 0xffffff, { lab: { py: 'floppy' } }); }); } });
def('calculator', 0.09, 0.15, 0.022, (k, r) => { k.box(0.09, 0.02, 0.15, 0, 0.01, 0, pick([0x2a2a28, 0xb8b0a0], r)).box(0.07, 0.002, 0.03, 0, 0.0205, -0.05, 0x3a5a40).box(0.074, 0.0015, 0.085, 0, 0.0205, 0.025, 0xffffff, { lab: { py: 'keys' } }); });
def('cigs', 0.09, 0.06, 0.024, (k, r) => { k.box(0.055, 0.022, 0.085, -0.012, 0.011, 0, 0xffffff, { ry: Math.PI / 2, lab: { py: 'cig', pz: 'cig' } }); k.box(0.02, 0.012, 0.045, 0.032, 0.006, 0.01, pick([0xa02020, 0x2050a0, 0xd8b020], r)); });
def('mugpens', 0.09, 0.09, 0.16, (k, r) => { const c = pick([0xe0d8c8, 0x3a5a8a, 0x8a3a2a, 0x2a5a3a], r); k.cyl(0.04, 0.09, 0, 0.045, 0, c, { cap: 0x2a2018, seg: 10 }); for (let i = 0; i < 3; i++) k.cyl(0.004, 0.14, (r() - 0.5) * 0.04, 0.09, (r() - 0.5) * 0.04, pick([0x1a2a8a, 0x1c1c1c, 0xa02020, 0xd8b020], r), { rx: (r() - 0.5) * 0.4, rz: (r() - 0.5) * 0.4, seg: 5 }); });
def('ruler', 0.31, 0.035, 0.004, (k, r) => { k.box(0.305, 0.003, 0.03, 0, 0.0015, 0, pick([0xc8a868, 0xd8e4e8], r)); k.box(0.16, 0.003, 0.008, 0.02, 0.0045, 0.004, C.steel, { ry: 0.3 }); k.ring(0.012, 0.0025, -0.06, 0.004, 0.01, C.black); k.ring(0.012, 0.0025, -0.06, 0.004, -0.012, C.black); });
def('papers', 0.23, 0.3, 0.012, (k, r) => { const n = 2 + Math.floor(r() * 6); for (let i = 0; i < n; i++) k.box(0.215, 0.0012, 0.28, (r() - 0.5) * 0.012, 0.0008 + i * 0.0014, (r() - 0.5) * 0.012, 0xffffff, { ry: (r() - 0.5) * 0.12, lab: { py: pick(['typed', 'typed', 'lined', 'chart', 'memo'], r) } }); });
def('keys', 0.08, 0.06, 0.008, (k, r) => { k.ring(0.016, 0.0018, 0, 0.002, 0, C.steel); const n = 2 + Math.floor(r() * 3); for (let i = 0; i < n; i++) { const a = -0.6 + i * 0.5; k.box(0.05, 0.002, 0.014, 0.016 + Math.cos(a) * 0.03, 0.002, Math.sin(a) * 0.03, pick([C.brass, C.steel], r), { ry: -a }); } if (r() < 0.6) k.box(0.03, 0.006, 0.018, -0.03, 0.003, 0.01, pick([0xa02020, 0x2050a0, C.tan], r)); });
def('coins', 0.06, 0.05, 0.006, (k, r) => { const n = 2 + Math.floor(r() * 4); for (let i = 0; i < n; i++) k.cyl(0.011 + r() * 0.003, 0.0018, (r() - 0.5) * 0.04, 0.001 + (i % 2) * 0.0018, (r() - 0.5) * 0.03, pick([0xb0a890, 0xb07a40], r), { seg: 8 }); });
def('notebook', 0.1, 0.15, 0.012, (k, r) => { k.box(0.1, 0.01, 0.15, 0, 0.005, 0, pick([0x2a4a6a, 0x7a2a22, 0x2a2a28, 0x4a6a3a], r)).box(0.096, 0.009, 0.146, 0.003, 0.005, 0, C.paper, { lab: { px: 'cardedge' } }); });
def('whisky', 0.27, 0.08, 0.08, (k, r) => { k.sub(0, 0.038, 0, 0, 0, Math.PI / 2, () => { k.cyl(0.036, 0.19, 0, 0, 0, C.amber, { clear: true }); k.cyl(0.03, 0.13, 0, -0.02, 0, 0x6a2a08); k.cyl(0.0365, 0.07, 0, -0.01, 0, 0xffffff, { lab: 'whisky', open: true }); k.cyl(0.013, 0.05, 0, 0.12, 0, C.amber, { clear: true }); k.cyl(0.014, 0.02, 0, 0.15, 0, 0x2a2a28); }); });
def('pillbottle', 0.045, 0.045, 0.085, (k, r) => { k.cyl(0.02, 0.065, 0, 0.0325, 0, C.amber, { clear: true }); k.cyl(0.016, 0.03 + r() * 0.025, 0, 0.018, 0, pick([0xe8e8e0, 0xd8c8a0, 0x80a0c8], r)); k.cyl(0.0205, 0.035, 0, 0.032, 0, 0xffffff, { lab: pick(['rx1', 'rx2', 'rx3', 'aspirin', 'vitc'], r), open: true }); k.cyl(0.021, 0.016, 0, 0.073, 0, 0xf0f0e8, { seg: 10 }); });
def('batteries', 0.1, 0.08, 0.035, (k, r) => { const n = 2 + Math.floor(r() * 3); for (let i = 0; i < n; i++) k.sub(-0.035 + i * 0.024, 0.016, 0, 0, Math.PI / 2, 0, () => { k.cyl(0.016, 0.06, 0, 0, 0, 0xffffff, { lab: 'batt', cap: C.steel }); }); k.box(0.1, 0.035, 0.075, 0, 0.0175, 0, 0xd0e4e8, { clear: true }); });
def('radio', 0.19, 0.065, 0.12, (k, r) => { const c = pick([0x2a2a28, 0x8a7a5a, 0xa02a20], r); k.box(0.18, 0.11, 0.06, 0, 0.055, 0, c).box(0.1, 0.07, 0.002, -0.03, 0.055, 0.031, 0xffffff, { lab: 'grill' }).cyl(0.012, 0.01, 0.05, 0.08, 0.034, C.steel, { rx: Math.PI / 2, seg: 8 }).cyl(0.009, 0.01, 0.05, 0.04, 0.034, C.steel, { rx: Math.PI / 2, seg: 8 }).box(0.04, 0.012, 0.002, 0.05, 0.02, 0.031, 0xd8c890).cyl(0.002, 0.16, 0.07, 0.19, -0.02, C.steel, { rz: -0.5, seg: 4 }); });
def('taperoll', 0.07, 0.07, 0.022, (k, r) => { const c = pick([0x1a1a1a, 0xd8c8a0, 0x2a4a9a, 0xc8b030], r); k.cyl(0.032, 0.02, 0, 0.01, 0, c, { seg: 10, cap: c }); k.cyl(0.02, 0.021, 0, 0.0105, 0, 0x9a7a50, { seg: 8, open: true }); });
def('photo', 0.1, 0.13, 0.003, (k, r) => { k.box(0.09, 0.0015, 0.12, 0, 0.001, 0, 0xffffff, { lab: { py: pick(['photo1', 'photo2'], r) }, ry: (r() - 0.5) * 0.3 }); });
def('candy', 0.09, 0.09, 0.03, (k, r) => { k.cyl(0.042, 0.026, 0, 0.013, 0, pick([0xa02020, 0x2a6a3a, 0xd0a020], r), { seg: 12 }); k.cyl(0.044, 0.008, 0, 0.027, 0, 0xc8c8c0, { seg: 12 }); });
def('book', 0.15, 0.22, 0.035, (k, r) => { const c = pick([0x5a2a20, 0x2a3a5a, 0x3a4a2a, 0x6a5a3a, 0x202020], r), t = 0.025 + r() * 0.01; k.box(0.15, t, 0.22, 0, t / 2, 0, c).box(0.142, t - 0.004, 0.212, 0.004, t / 2, 0, C.paper, { lab: { px: 'cardedge', pz: 'cardedge' } }); });
def('mags', 0.21, 0.28, 0.03, (k, r) => { const n = 2 + Math.floor(r() * 4); for (let i = 0; i < n; i++) k.box(0.205, 0.005, 0.27, (r() - 0.5) * 0.015, 0.0025 + i * 0.0052, (r() - 0.5) * 0.015, 0xffffff, { ry: (r() - 0.5) * 0.2, lab: { py: pick(['mag1', 'mag2', 'mag3', 'mag4'], r) } }); });
// --- medical ---
def('syringes', 0.2, 0.12, 0.05, (k, r) => { const n = 3 + Math.floor(r() * 4); for (let i = 0; i < n; i++) { const z = -0.045 + i * 0.016; k.cyl(0.006, 0.09, -0.01, 0.012, z, 0xe8f0f0, { rz: Math.PI / 2, seg: 6, clear: true }); k.cyl(0.0035, 0.05, 0.055, 0.012, z, 0xe0e0e0, { rz: Math.PI / 2, seg: 5 }); k.box(0.004, 0.016, 0.016, 0.082, 0.012, z, 0xe0e0e0); k.cyl(0.0008, 0.03, -0.07, 0.012, z, C.steel, { rz: Math.PI / 2, seg: 3 }); } k.box(0.2, 0.004, 0.12, 0, 0.002, 0, 0xe8e8e0); k.box(0.2, 0.045, 0.12, 0, 0.0245, 0, 0xd0e4e8, { clear: true }); k.box(0.08, 0.0012, 0.035, 0.04, 0.0476, 0.03, 0xffffff, { lab: { py: 'syringe' } }); });
def('gauze', 0.13, 0.085, 0.065, (k, r) => { k.box(0.13, 0.06, 0.085, 0, 0.03, 0, 0xffffff, { lab: { pz: 'gauze', py: 'gauze' } }); });
def('gloves', 0.25, 0.125, 0.09, (k, r) => { k.box(0.24, 0.065, 0.12, 0, 0.0325, 0, 0xffffff, { lab: { pz: 'gloves', py: 'gloves' } }); k.box(0.1, 0.012, 0.05, 0.02, 0.071, 0, 0xe8dcc0, { ry: 0.4, rz: 0.15 }); for (let i = 0; i < 3; i++) k.box(0.03, 0.008, 0.01, 0.08, 0.072, -0.015 + i * 0.013, 0xe8dcc0, { ry: 0.4 + i * 0.1 }); });
def('steth', 0.22, 0.18, 0.03, (k, r) => { k.ring(0.06, 0.005, 0, 0.006, 0.02, pick([0x1c1c1c, 0x2a3a5a], r), { arc: 4.6, seg: 14 }); k.cyl(0.02, 0.012, 0.075, 0.006, -0.05, C.steel, { seg: 10 }); k.box(0.12, 0.006, 0.006, -0.05, 0.004, -0.06, C.steel, { ry: 0.3 }); k.box(0.1, 0.006, 0.006, -0.07, 0.004, -0.03, C.steel, { ry: -0.2 }); });
def('thermo', 0.15, 0.04, 0.02, (k, r) => { k.box(0.15, 0.016, 0.035, 0, 0.008, 0, 0xffffff, { lab: { py: 'thermo' } }); });
def('vials', 0.16, 0.07, 0.085, (k, r) => { k.box(0.16, 0.03, 0.065, 0, 0.015, 0, pick([0xe8e8e0, 0x3a6a8a], r)); const n = 3 + Math.floor(r() * 4), liq = pick([0x8a2a2a, 0x6a8a3a, 0xd8c060, 0x3a5a9a], r); for (let i = 0; i < n; i++) { const x = -0.06 + i * 0.02; k.cyl(0.007, 0.065, x, 0.05, 0, 0xe0f0f0, { clear: true, seg: 6 }); k.cyl(0.0058, 0.02 + r() * 0.03, x, 0.025, 0, liq, { seg: 6 }); k.cyl(0.0075, 0.008, x, 0.086, 0, pick([0xa02020, 0x2050a0, 0x606060], r), { seg: 6 }); } });
def('kidney', 0.22, 0.12, 0.03, (k, r) => { k.box(0.2, 0.005, 0.1, 0, 0.0025, 0, C.steel); for (const s of [-1, 1]) { k.box(0.2, 0.022, 0.004, 0, 0.013, s * 0.05, C.steel); k.box(0.004, 0.022, 0.1, s * 0.1, 0.013, 0, C.steel); } for (let i = 0; i < 3; i++) k.box(0.14, 0.004, 0.008, (r() - 0.5) * 0.03, 0.008 + i * 0.004, -0.03 + i * 0.025, 0xd0d4d0, { ry: (r() - 0.5) * 0.3 }); });
def('bandages', 0.15, 0.07, 0.065, (k, r) => { const n = 2 + Math.floor(r() * 2); for (let i = 0; i < n; i++) k.cyl(0.03, 0.055, -0.05 + i * 0.05, 0.03, 0, 0xf0f0e8, { rz: Math.PI / 2, seg: 10, cap: 0xd8d8d0 }); });
def('specimen', 0.09, 0.09, 0.16, (k, r) => { k.cyl(0.042, 0.13, 0, 0.065, 0, 0xd8e8e0, { clear: true, seg: 12 }); k.cyl(0.036, 0.1, 0, 0.055, 0, pick([0x6a6a3a, 0x8a5a4a, 0x5a6a5a], r), { seg: 10 }); k.cyl(0.03, 0.03, 0.004, 0.05, 0.006, pick([0xa08070, 0x8a7a5a], r), { seg: 8, rz: 0.4 }); k.cyl(0.044, 0.02, 0, 0.14, 0, 0x2a2a28, { seg: 12 }); k.cyl(0.0425, 0.04, 0, 0.09, 0, 0xffffff, { lab: pick(['specimen', 'specimen2'], r), open: true, seg: 12 }); });
def('ampoules', 0.14, 0.1, 0.06, (k, r) => { k.box(0.14, 0.025, 0.1, 0, 0.0125, 0, 0xffffff, { lab: { pz: 'ampoule' } }); for (let i = 0; i < 4; i++) for (let j = 0; j < 3; j++) if (r() < 0.8) k.cyl(0.006, 0.045, -0.05 + i * 0.033, 0.045, -0.03 + j * 0.03, 0xe0f0f0, { clear: true, seg: 6 }); });
def('bottle', 0.07, 0.07, 0.2, (k, r) => { const lab = pick(['iodine', 'ethanol', 'saline', 'sample'], r), body = lab === 'iodine' ? C.amber : 0xd8e8e8; k.cyl(0.032, 0.15, 0, 0.075, 0, body, { clear: true, seg: 10 }); k.cyl(0.027, 0.05 + r() * 0.08, 0, 0.04, 0, lab === 'iodine' ? 0x4a1a08 : 0xc0d8d8, { seg: 8 }); k.cyl(0.0325, 0.06, 0, 0.075, 0, 0xffffff, { lab, open: true }); k.cyl(0.014, 0.03, 0, 0.165, 0, body, { clear: true, seg: 8 }); k.cyl(0.016, 0.02, 0, 0.19, 0, pick([0x1c1c1c, 0xe0e0e0, 0xa02020], r), { seg: 8 }); });
def('eyedrops', 0.03, 0.03, 0.08, (k, r) => { k.cyl(0.013, 0.05, 0, 0.025, 0, 0xffffff, { lab: 'eyedrop', cap: 0xf0f0f0, seg: 8 }); k.cyl(0.006, 0.03, 0, 0.065, 0, 0xe0e0e0, { rt: 0.002, seg: 6 }); });
// --- archive / film / sound ---
def('filmcans', 0.2, 0.2, 0.08, (k, r) => { const n = 1 + Math.floor(r() * 3); for (let i = 0; i < n; i++) { const y = 0.013 + i * 0.026; k.cyl(0.092, 0.024, (r() - 0.5) * 0.01, y, (r() - 0.5) * 0.01, pick([0x8a8a80, 0x5a5a50, 0x8a7040], r), { seg: 14 }); k.box(0.07, 0.0008, 0.025, 0, y + 0.0125, 0, 0xffffff, { lab: { py: pick(['film', 'microfilm', 'vhs2'], r) }, ry: r() }); } });
def('microfilm', 0.105, 0.105, 0.045, (k, r) => { k.box(0.1, 0.04, 0.1, 0, 0.02, 0, pick([0xd8d0b8, 0x8a7a5a], r), { lab: { pz: 'microfilm', py: 'microfilm' } }); });
def('negatives', 0.13, 0.25, 0.01, (k, r) => { const n = 1 + Math.floor(r() * 3); for (let i = 0; i < n; i++) k.box(0.12, 0.003, 0.24, (r() - 0.5) * 0.01, 0.0015 + i * 0.0032, 0, pick([0xd8c8a0, 0xc8b890], r), { ry: (r() - 0.5) * 0.1, lab: i === n - 1 ? { py: 'negatives' } : null }); });
def('reelbox', 0.19, 0.19, 0.035, (k, r) => { k.box(0.185, 0.03, 0.185, 0, 0.015, 0, 0xffffff, { lab: { py: pick(['reel', 'reel2'], r) } }); });
def('reel', 0.18, 0.18, 0.016, (k, r) => { const c = pick([0x8a8a90, 0xc8c8c8, 0x3a3a3a], r); k.cyl(0.088, 0.0015, 0, 0.0008, 0, c, { seg: 14 }).cyl(0.088, 0.0015, 0, 0.0145, 0, c, { seg: 14 }).cyl(0.05 + r() * 0.03, 0.012, 0, 0.0075, 0, 0x3a2a1a, { seg: 12 }).cyl(0.012, 0.013, 0, 0.0075, 0, 0x1c1c1c, { seg: 6 }); });
def('vhs', 0.19, 0.105, 0.026, (k, r) => { k.box(0.187, 0.025, 0.103, 0, 0.0125, 0, C.black, { lab: { py: pick(['vhs', 'vhs2'], r) } }); });
def('cardbundle', 0.13, 0.08, 0.05, (k, r) => { k.box(0.127, 0.045, 0.077, 0, 0.0225, 0, C.paper, { lab: { pz: 'cardedge', px: 'cardedge' } }); k.box(0.008, 0.047, 0.08, 0.02, 0.0235, 0, 0xa03020); });
def('folders', 0.24, 0.31, 0.03, (k, r) => { const n = 1 + Math.floor(r() * 4); for (let i = 0; i < n; i++) { const y = 0.002 + i * 0.006; k.box(0.235, 0.004, 0.305, (r() - 0.5) * 0.012, y, (r() - 0.5) * 0.012, pick([C.manila, 0xb8a060, 0x9a8a6a, 0xa8402a], r), { ry: (r() - 0.5) * 0.1, lab: i === n - 1 && r() < 0.7 ? { py: pick(['confid', 'payroll', 'memo', 'reserved'], r) } : null }); if (r() < 0.5) k.box(0.21, 0.0012, 0.27, 0.02, y + 0.0028, 0.02, 0xffffff, { ry: 0.12, lab: { py: 'typed' } }); } });
// --- maintenance ---
def('partsbox', 0.21, 0.13, 0.065, (k, r) => { // a clear plastic organiser: compartments of fuses, screws, washers, resistors
  const cols = 4, rows = 2, cw = 0.2 / cols, cd = 0.12 / rows; k.box(0.2, 0.004, 0.12, 0, 0.002, 0, 0xd8e0e0, { clear: true });
  for (let i = 1; i < cols; i++) k.box(0.002, 0.05, 0.12, -0.1 + i * cw, 0.027, 0, 0xd8e0e0, { clear: true }); k.box(0.2, 0.05, 0.002, 0, 0.027, 0, 0xd8e0e0, { clear: true });
  for (let i = 0; i < cols; i++) for (let j = 0; j < rows; j++) { const kind = pick(['fuse', 'screw', 'washer', 'res', 'nut'], r), cx = -0.1 + cw * (i + 0.5), cz = -0.06 + cd * (j + 0.5), n = 4 + Math.floor(r() * 6);
    for (let q = 0; q < n; q++) { const x = cx + (r() - 0.5) * (cw - 0.014), z = cz + (r() - 0.5) * (cd - 0.014), y = 0.006 + r() * 0.01;
      if (kind === 'fuse') k.box(0.012, 0.004, 0.006, x, y, z, pick([0xc02020, 0x2050c0, 0xd8b020], r), { ry: r() * 3 });
      else if (kind === 'screw') k.cyl(0.0015, 0.016, x, y, z, C.steel, { rz: Math.PI / 2, ry: r() * 3, seg: 4 });
      else if (kind === 'washer') k.cyl(0.004, 0.0012, x, y, z, 0xb0b0a8, { seg: 6 });
      else if (kind === 'res') k.cyl(0.0018, 0.008, x, y, z, 0xd8b890, { rz: Math.PI / 2, ry: r() * 3, seg: 4 });
      else k.cyl(0.0035, 0.003, x, y, z, 0x8a8a80, { seg: 6 }); } }
  k.box(0.21, 0.06, 0.13, 0, 0.03, 0, 0xd0e4e8, { clear: true }); k.box(0.07, 0.002, 0.0012, 0, 0.045, 0.0656, 0xffffff, { lab: { pz: pick(['fuses', 'screws'], r) } }); });
def('fusebox', 0.11, 0.065, 0.045, (k, r) => { k.box(0.105, 0.04, 0.062, 0, 0.02, 0, 0xffffff, { lab: { pz: 'fuses', nz: 'fuses' } }); for (let i = 0; i < 6; i++) k.box(0.012, 0.006, 0.05, -0.042 + i * 0.016, 0.042, 0, pick([0xc8b030, 0xc02020, 0x2050c0], r)); });
def('wire', 0.2, 0.2, 0.04, (k, r) => { const c = pick([0x1a1a1a, 0xa02020, 0x2050a0, 0xd8d0b0], r); for (let i = 0; i < 3; i++) k.ring(0.075 - i * 0.012, 0.008, 0, 0.008 + i * 0.013, 0, c, { seg: 12 }); });
def('meter', 0.1, 0.18, 0.05, (k, r) => { k.box(0.09, 0.04, 0.17, 0, 0.02, 0, 0xd8b020).box(0.07, 0.002, 0.04, 0, 0.041, -0.05, 0x3a4a3a).cyl(0.022, 0.006, 0, 0.042, 0.02, C.dark, { seg: 10 }).box(0.04, 0.003, 0.004, 0, 0.046, 0.02, 0xe0e0e0); k.box(0.004, 0.004, 0.12, -0.02, 0.003, 0.14, 0xa02020, { ry: 0.3 }); k.box(0.004, 0.004, 0.12, 0.02, 0.003, 0.14, C.black, { ry: -0.25 }); });
def('spray', 0.06, 0.06, 0.2, (k, r) => { k.cyl(0.026, 0.16, 0, 0.08, 0, 0xffffff, { lab: 'spray', cap: C.steel, seg: 10 }); k.cyl(0.02, 0.03, 0, 0.175, 0, pick([0xa02020, 0x1c1c1c, 0x2050a0], r), { seg: 8 }); });
def('workgloves', 0.22, 0.14, 0.03, (k, r) => { const c = pick([0xb89860, 0x8a6a40, 0xd8c8a0], r); for (const s of [-1, 1]) { k.box(0.17, 0.014, 0.08, s * 0.02, 0.007 + (s > 0 ? 0.012 : 0), s * 0.02, c, { ry: s * 0.25 }); k.box(0.05, 0.012, 0.03, s * 0.02 + 0.1, 0.007 + (s > 0 ? 0.012 : 0), s * 0.02 + 0.03 * s, c, { ry: s * 0.6 }); } });
def('torch', 0.22, 0.05, 0.045, (k, r) => { const c = pick([0x1c1c1c, 0xa02020, 0x3a5a3a], r); k.sub(0, 0.022, 0, 0, 0, Math.PI / 2, () => { k.cyl(0.018, 0.16, 0, -0.01, 0, c, { seg: 8 }); k.cyl(0.024, 0.05, 0, 0.09, 0, c, { rb: 0.018, seg: 8, cap: 0xe8e8d0 }); }); });
def('screwdrivers', 0.22, 0.09, 0.03, (k, r) => { for (let i = 0; i < 3; i++) { const z = -0.03 + i * 0.03, c = pick([0xc02020, 0xd8b020, 0x2050a0, 0x1c1c1c], r); k.cyl(0.012, 0.09, -0.05, 0.012, z, c, { rz: Math.PI / 2, seg: 6 }); k.cyl(0.003, 0.11, 0.05, 0.012, z, C.steel, { rz: Math.PI / 2, seg: 4 }); } });
def('bulbs', 0.07, 0.07, 0.13, (k, r) => { k.box(0.065, 0.12, 0.065, 0, 0.06, 0, 0xffffff, { lab: { pz: 'bulbs', px: 'bulbs', nz: 'bulbs', nx: 'bulbs' } }); });
def('etape', 0.08, 0.08, 0.025, (k, r) => { k.cyl(0.035, 0.02, 0, 0.01, 0, C.black, { seg: 12 }); k.cyl(0.0355, 0.012, 0, 0.01, 0, 0xffffff, { lab: 'etape', open: true, seg: 12 }); });
// --- kitchen ---
def('can', 0.08, 0.08, 0.115, (k, r) => { k.cyl(0.037, 0.11, 0, 0.055, 0, 0xffffff, { lab: pick(['beans', 'soup', 'peaches', 'soup'], r), cap: 0xb8b8b0, seg: 12 }); });
def('coffee', 0.13, 0.13, 0.15, (k, r) => { k.cyl(0.062, 0.14, 0, 0.07, 0, 0xffffff, { lab: 'coffee', cap: 0xc8c8c0, seg: 14 }); k.cyl(0.064, 0.012, 0, 0.144, 0, 0x2a2a28, { seg: 14 }); });
def('cereal', 0.2, 0.075, 0.28, (k, r) => { k.box(0.19, 0.27, 0.07, 0, 0.135, 0, 0xffffff, { lab: { pz: 'cereal', nz: 'cereal' } }); });
def('sugar', 0.1, 0.1, 0.16, (k, r) => { k.cyl(0.045, 0.14, 0, 0.07, 0, 0xe0ecec, { clear: true, seg: 12 }); k.cyl(0.04, 0.06 + r() * 0.06, 0, 0.04, 0, 0xf4f4f0, { seg: 10 }); k.cyl(0.047, 0.02, 0, 0.15, 0, pick([0xa02020, 0xd8d8d0, 0x2a5a8a], r), { seg: 12 }); });
def('cola', 0.07, 0.07, 0.24, (k, r) => { k.cyl(0.03, 0.17, 0, 0.085, 0, 0x5a3a20, { clear: true, seg: 10 }); k.cyl(0.026, 0.12, 0, 0.065, 0, 0x2a1408, { seg: 8 }); k.cyl(0.0305, 0.05, 0, 0.09, 0, 0xffffff, { lab: 'cola', open: true }); k.cyl(0.012, 0.06, 0, 0.2, 0, 0x5a3a20, { clear: true, rb: 0.028, seg: 8 }); k.cyl(0.013, 0.012, 0, 0.234, 0, 0xc0c0b8, { seg: 8 }); });
def('tea', 0.13, 0.07, 0.08, (k, r) => { k.box(0.125, 0.075, 0.065, 0, 0.0375, 0, 0xffffff, { lab: { pz: 'tea', py: 'tea' } }); });
def('mug', 0.1, 0.09, 0.095, (k, r) => { const c = pick([0xe0d8c8, 0x3a5a8a, 0x8a3a2a, 0x2a5a3a, 0xd8b040], r); k.cyl(0.04, 0.09, 0, 0.045, 0, c, { cap: 0x3a2618, seg: 10 }); k.ring(0.022, 0.006, 0.045, 0.05, 0, c, { rx: 0, seg: 8 }); });
def('thermos', 0.1, 0.1, 0.3, (k, r) => { const c = pick([0x3a6a4a, 0xa02a20, 0x2a3a6a, 0x8a8a80], r); k.cyl(0.045, 0.24, 0, 0.12, 0, c, { seg: 10 }).cyl(0.048, 0.06, 0, 0.27, 0, 0x2a2a28, { seg: 10 }).cyl(0.047, 0.012, 0, 0.012, 0, 0x2a2a28, { seg: 10 }); });
def('lunchbox', 0.24, 0.11, 0.2, (k, r) => { const c = pick([0xa03020, 0x2a5a8a, 0x3a6a3a, 0xd8b030], r); k.box(0.23, 0.15, 0.1, 0, 0.075, 0, c, { lab: { pz: 'lunch' } }); k.dome(0.05, 0, 0.15, 0, c, { theta: Math.PI / 2, sy: 0.35, seg: 8 }); k.box(0.08, 0.012, 0.012, 0, 0.175, 0, C.dark); });
// --- personal (lockers) ---
def('boots', 0.22, 0.3, 0.3, (k, r) => { const c = pick([0x2a1e14, 0x1c1c1c, 0x5a3a20, 0x6a5a3a], r), ry = (r() - 0.5) * 0.3; for (const s of [-1, 1]) k.sub(s * 0.055, 0, s * 0.02, ry * s, 0, 0, () => { k.box(0.095, 0.035, 0.28, 0, 0.0175, 0, 0x1a1a18); k.box(0.09, 0.08, 0.26, 0, 0.07, 0.005, c); k.box(0.085, 0.18, 0.11, 0, 0.18, -0.07, c); k.box(0.07, 0.004, 0.1, 0, 0.271, -0.07, 0x1a1210); }); });
def('sneakers', 0.22, 0.3, 0.1, (k, r) => { const c = pick([0xe0e0d8, 0x2a3a6a, 0xa02a20], r); for (const s of [-1, 1]) k.sub(s * 0.055, 0, s * 0.015, (r() - 0.5) * 0.3, 0, 0, () => { k.box(0.09, 0.025, 0.27, 0, 0.0125, 0, 0xd8d8d0); k.box(0.085, 0.06, 0.24, 0, 0.055, 0, c); k.box(0.06, 0.03, 0.1, 0, 0.085, 0.05, c); }); });
def('gymbag', 0.38, 0.2, 0.22, (k, r) => { const c = pick([0x2a3a6a, 0x1c1c1c, 0x6a2a2a, 0x3a5a3a], r); k.box(0.36, 0.18, 0.19, 0, 0.09, 0, c).box(0.3, 0.006, 0.01, 0, 0.181, 0.03, 0xb0b0a8).box(0.08, 0.14, 0.004, 0.08, 0.08, 0.097, 0xd8d8d0); k.ring(0.06, 0.008, -0.05, 0.19, 0, C.dark, { arc: Math.PI, rx: 0, seg: 8 }); });
def('hardhat', 0.26, 0.3, 0.13, (k, r) => { const c = pick([0xd8b020, 0xe8e8e0, 0xd86020, 0x2a5a9a], r); k.dome(0.11, 0, 0.012, 0, c, { seg: 12 }); k.cyl(0.13, 0.012, 0, 0.006, 0.02, c, { seg: 14 }); k.box(0.02, 0.02, 0.02, 0, 0.12, 0, c); });
def('towel', 0.32, 0.2, 0.06, (k, r) => { const c = pick([0xe8e8e0, 0x7a9ab8, 0xd8c8a8, 0xa83a3a], r); const n = 1 + Math.floor(r() * 3); for (let i = 0; i < n; i++) k.box(0.3, 0.018, 0.19, (r() - 0.5) * 0.02, 0.009 + i * 0.019, 0, tint(c, r), { ry: (r() - 0.5) * 0.08 }); });
def('toiletry', 0.24, 0.12, 0.2, (k, r) => { k.box(0.2, 0.09, 0.1, -0.02, 0.045, 0, pick([0x3a3a40, 0x5a3a2a, 0x2a4a5a], r)); k.cyl(0.026, 0.15, 0.09, 0.075, 0.01, 0xffffff, { lab: 'shave', cap: 0x2050a0, seg: 8 }); k.box(0.07, 0.022, 0.045, -0.04, 0.1, 0.01, 0xffffff, { lab: { pz: 'soap', py: 'soap' } }); });
def('briefcase', 0.44, 0.1, 0.34, (k, r) => { const c = pick([0x4a2a18, 0x1c1c1c, 0x6a4a2a], r); k.box(0.44, 0.32, 0.09, 0, 0.16, 0, c).box(0.44, 0.005, 0.092, 0, 0.29, 0, 0x2a1a10).box(0.03, 0.012, 0.01, -0.12, 0.29, 0.047, C.brass).box(0.03, 0.012, 0.01, 0.12, 0.29, 0.047, C.brass); k.ring(0.04, 0.007, 0, 0.32, 0, 0x2a1a10, { arc: Math.PI, rx: 0, seg: 8 }); });
def('umbrella', 0.06, 0.06, 0.9, (k, r) => { const c = pick([0x1c1c1c, 0x2a3a5a, 0x5a2a2a], r); k.cyl(0.035, 0.62, 0, 0.42, 0, c, { rt: 0.012, rb: 0.03, seg: 8 }).cyl(0.004, 0.12, 0, 0.06, 0, C.steel, { seg: 4 }).cyl(0.012, 0.13, 0, 0.79, 0, 0x4a2a18, { seg: 6 }); });
def('mirrorsmall', 0.12, 0.02, 0.16, (k, r) => { k.box(0.12, 0.16, 0.006, 0, 0.08, 0, 0x8a8a80).box(0.105, 0.145, 0.002, 0, 0.08, 0.004, 0xa8b8bc); });
// --- things that hang from the locker's hook (built hanging: the top is at y = 0) ---
def('jacket', 0.38, 0.12, 0.78, (k, r) => { const c = r.col ?? pick([0x2a3450, 0x4a3a2a, 0x4a5236, 0x3a5a7a, 0x6a2a22, 0x2a2a28], r);
  k.box(0.34, 0.6, 0.09, 0, -0.38, 0, c).box(0.08, 0.52, 0.08, -0.15, -0.36, 0.01, tint(c, r, 0.1), { rz: 0.06 }).box(0.08, 0.52, 0.08, 0.15, -0.36, 0.01, tint(c, r, 0.1), { rz: -0.06 }).box(0.2, 0.06, 0.1, 0, -0.07, 0, tint(c, r, 0.2))
    .box(0.012, 0.55, 0.004, 0.01, -0.38, 0.047, 0x1a1a18).box(0.012, 0.012, 0.03, 0, -0.035, 0, C.steel); }, { hang: true });
def('labcoat', 0.4, 0.12, 0.98, (k, r) => { const c = 0xe4e4dc; k.box(0.36, 0.86, 0.08, 0, -0.5, 0, c).box(0.08, 0.6, 0.075, -0.16, -0.38, 0.008, 0xdcdcd4, { rz: 0.05 }).box(0.08, 0.6, 0.075, 0.16, -0.38, 0.008, 0xdcdcd4, { rz: -0.05 }).box(0.2, 0.06, 0.09, 0, -0.07, 0, 0xd8d8d0)
    .box(0.08, 0.1, 0.004, 0.08, -0.26, 0.042, 0xd4d4cc).box(0.07, 0.022, 0.002, -0.08, -0.22, 0.042, 0xffffff, { lab: pick(['name1', 'name2', 'name4'], r) }); for (let i = 0; i < 2; i++) k.cyl(0.004, 0.06, 0.06 + i * 0.012, -0.2, 0.046, pick([0x1a2a8a, 0x1c1c1c, 0xa02020], r), { seg: 5 }); k.box(0.012, 0.012, 0.03, 0, -0.035, 0, C.steel); }, { hang: true });
def('uniform', 0.38, 0.12, 0.8, (k, r) => { const c = 0x3a4250; k.box(0.34, 0.62, 0.09, 0, -0.39, 0, c).box(0.08, 0.5, 0.08, -0.15, -0.34, 0.01, c, { rz: 0.06 }).box(0.08, 0.5, 0.08, 0.15, -0.34, 0.01, c, { rz: -0.06 }).box(0.03, 0.04, 0.004, -0.1, -0.2, 0.047, C.brass).box(0.07, 0.02, 0.002, 0.08, -0.2, 0.047, 0xffffff, { lab: 'name3' }).box(0.34, 0.04, 0.094, 0, -0.62, 0, 0x1c1c1c).box(0.012, 0.012, 0.03, 0, -0.035, 0, C.steel); }, { hang: true });
def('hanger', 0.36, 0.04, 0.12, (k, r) => { k.box(0.32, 0.006, 0.006, 0, -0.1, 0, pick([0xb0b0a8, 0x8a6a40], r)).box(0.16, 0.006, 0.006, -0.08, -0.07, 0, 0xb0b0a8, { rz: 0.36 }).box(0.16, 0.006, 0.006, 0.08, -0.07, 0, 0xb0b0a8, { rz: -0.36 }).box(0.006, 0.04, 0.006, 0, -0.03, 0, 0xb0b0a8); }, { hang: true });

// ============================ themes ============================
// pools: [item, weight]
const P = {
  office: [['stapler', 2], ['pens', 3], ['stamp', 1], ['cardbox', 1.5], ['clipbox', 2], ['envelopes', 2], ['cassettes', 1.5], ['floppies', 1.2], ['calculator', 1.2], ['cigs', 1], ['ruler', 1.2], ['papers', 3], ['keys', 1], ['coins', 0.8], ['notebook', 1.5], ['photo', 0.6], ['candy', 0.6], ['taperoll', 1], ['folders', 2], ['pillbottle', 0.5], ['whisky', 0.3]],
  records: [['folders', 4], ['papers', 3], ['cardbundle', 2], ['cardbox', 1.5], ['envelopes', 2], ['clipbox', 1], ['stamp', 1.2], ['pens', 1], ['negatives', 0.8], ['cassettes', 0.8], ['floppies', 0.6]],
  guard: [['torch', 2], ['cigs', 2], ['keys', 2], ['coins', 1], ['radio', 1.2], ['batteries', 1.5], ['mags', 2], ['papers', 1.5], ['pens', 1], ['whisky', 0.6], ['photo', 0.8], ['notebook', 1], ['candy', 0.5]],
  medical: [['syringes', 2], ['gauze', 2], ['gloves', 1.5], ['steth', 1], ['thermo', 1.2], ['vials', 1.5], ['kidney', 1.2], ['bandages', 1.5], ['pillbottle', 2], ['ampoules', 1.2], ['eyedrops', 0.8], ['papers', 1.2], ['pens', 0.8], ['clipbox', 0.5]],
  pharmacy: [['pillbottle', 4], ['ampoules', 2], ['syringes', 1.5], ['vials', 1.5], ['eyedrops', 1.2], ['gauze', 1], ['bottle', 1.2], ['papers', 0.8]],
  lab: [['vials', 2], ['specimen', 1.2], ['bottle', 1.5], ['gloves', 1], ['papers', 2], ['notebook', 1.2], ['reel', 0.6], ['cassettes', 1], ['meter', 1], ['partsbox', 0.8], ['etape', 0.6]],
  tech: [['partsbox', 3], ['fusebox', 2], ['wire', 1.5], ['meter', 1.2], ['spray', 1.2], ['workgloves', 1.2], ['torch', 1.2], ['screwdrivers', 1.5], ['bulbs', 1], ['etape', 1.5], ['batteries', 1], ['taperoll', 0.8]],
  supply: [['partsbox', 1.5], ['bulbs', 1.5], ['batteries', 1.2], ['taperoll', 1.2], ['clipbox', 1], ['gauze', 1], ['gloves', 1], ['towel', 1], ['spray', 0.8], ['papers', 0.8], ['fusebox', 1]],
  kitchen: [['can', 3], ['coffee', 1.5], ['cereal', 1], ['sugar', 1], ['cola', 1.2], ['tea', 1.2], ['mug', 2], ['candy', 0.6], ['cigs', 0.6]],
  photo: [['negatives', 3], ['filmcans', 2], ['photo', 2], ['envelopes', 1], ['bottle', 0.8], ['microfilm', 1], ['papers', 0.8]],
  film: [['filmcans', 3], ['microfilm', 2], ['vhs', 2], ['reelbox', 1.2], ['cardbundle', 0.8], ['papers', 0.8]],
  audio: [['reel', 2.5], ['reelbox', 2.5], ['cassettes', 2], ['papers', 1], ['etape', 0.6]],
  personal: [['photo', 1.5], ['mags', 1.5], ['cigs', 1], ['keys', 1], ['candy', 1], ['mug', 1], ['whisky', 0.5], ['book', 1.2], ['notebook', 1], ['coins', 0.8], ['pillbottle', 0.6]],
};
const pickW = (pool, r) => { let t = 0; for (const [, w] of pool) t += w; let x = r() * t; for (const [n, w] of pool) { if ((x -= w) <= 0) return n; } return pool[0][0]; };

// which theme a room has (area name + room id from its layout)
const ROOM = {
  admin: { SEC: 'guard', BR: 'kitchen', K: 'personal', R: 'records', SUP: 'supply', J: 'tech', TEL: 'tech', A: 'office', M: 'office', C: 'office' },
  medical: { PH: 'pharmacy', D1: 'tech', D2: 'tech', STO: 'supply', LIN: 'supply', MG: 'lab', NL: 'kitchen', OC: 'personal', O1: 'lab', O2: 'lab' },
  archive: { SEC: 'guard', PH: 'photo', DR: 'photo', AR: 'audio', MF: 'film', VR: 'film', VL: 'film', SH: 'records', AO: 'office' },
  ground: {}, hall: {}, child: {},
};
const AREA = { admin: 'office', medical: 'medical', archive: 'records', ground: 'guard', hall: 'lab', child: 'personal' };
export function themeAt(area, worldPos) {
  const rr = area && area.layout && area.layout.R ? area.layout.R.find((q) => { const x = worldPos.x - area.origin.x, z = worldPos.z - area.origin.z; return x >= q.x0 && x <= q.x1 && z >= q.z0 && z <= q.z1; }) : null;
  return (rr && ROOM[area.name] && ROOM[area.name][rr.id]) || AREA[area && area.name] || 'office';
}

// pack items from a pool into a rectangle (x0..x1, z0..z1) on a floor at y, none taller than hMax
export function fillRect(k, r, pool, x0, x1, z0, z1, y, hMax, o = {}) {
  const placed = (o.avoid || []).slice(); let n = 0; const max = o.max ?? 10, tries = o.tries ?? 36;
  for (let t = 0; t < tries && n < max; t++) {
    const name = typeof pool === 'string' ? pool : pickW(pool, r), it = IT[name]; if (!it || it.hang || it.h > hMax) continue;
    const rot = r() < (o.rotP ?? 0.5), w = rot ? it.d : it.w, d = rot ? it.w : it.d; if (w > x1 - x0 - 0.004 || d > z1 - z0 - 0.004) continue;
    const cx = x0 + w / 2 + 0.002 + r() * (x1 - x0 - w - 0.004), cz = z0 + d / 2 + 0.002 + r() * (z1 - z0 - d - 0.004);
    if (placed.some((p) => Math.abs(p.x - cx) < (p.w + w) / 2 + 0.006 && Math.abs(p.z - cz) < (p.d + d) / 2 + 0.006)) continue;
    placed.push({ x: cx, z: cz, w, d }); const jit = Math.min(0.12, 0.012 / Math.max(w, d)) * (r() - 0.5) * 2;
    k.at(cx, y, cz, (rot ? Math.PI / 2 : 0) + (o.flip !== false && r() < 0.5 ? Math.PI : 0) + jit); it.fn(k, r); n++;
  }
  return placed;
}
export function item(k, r, name, x, y, z, ry = 0) { const it = IT[name]; if (!it) return; k.at(x, y, z, ry); it.fn(k, r); }
export const ITEMS = IT, POOLS = P;

// ============================ containers ============================
// a drawer's tray (props.drawerBox): filled once its area is built (so story items already in it are left room)
const DRAWER_MOOD = [['full', 3], ['some', 4], ['few', 3], ['papers', 1.5], ['empty', 1]];
export function fillDrawer(area, dr) {
  if (dr.userData.filled || !dr.userData.inner) return; dr.userData.filled = true;
  const st = dr.userData.drawer; if (!st) return; // never opens: nothing to see
  const [iw] = dr.userData.inner, depth = dr.userData.depth, fh = dr.userData.front[1], floor = dr.userData.floor;
  const hMax = Math.max(0.01, fh - 0.04 - 0.012 - 0.014);
  let z0 = -depth + 0.016, z1 = -0.008; if (dr.userData.freeZ) { z0 = Math.max(z0, dr.userData.freeZ[0]); z1 = Math.min(z1, dr.userData.freeZ[1]); }
  if (z1 - z0 < 0.05) return;
  dr.updateMatrixWorld(true); const inv = new THREE.Matrix4().copy(dr.matrixWorld).invert(), avoid = [];
  for (const c of dr.children) { let story = false; c.traverse((q) => { if (q.userData && q.userData.item) story = true; }); if (!story) continue;
    const b = new THREE.Box3().setFromObject(c).applyMatrix4(inv); avoid.push({ x: (b.min.x + b.max.x) / 2, z: (b.min.z + b.max.z) / 2, w: b.max.x - b.min.x + 0.05, d: b.max.z - b.min.z + 0.05 }); }
  const r = nextRng(), theme = themeAt(area, dr.getWorldPosition(new THREE.Vector3())), mood = pickW(DRAWER_MOOD, r);
  if (mood === 'empty') { if (r() < 0.5) return; }
  const k = new Kit(), x0 = -iw / 2 + 0.004, x1 = iw / 2 - 0.004;
  const pool = mood === 'papers' ? [['papers', 3], ['folders', 2], ['envelopes', 1], ['pens', 1]] : P[theme] || P.office;
  const max = mood === 'full' ? 9 : mood === 'some' ? 5 : mood === 'papers' ? 4 : mood === 'empty' ? 1 : 2;
  // loose sheets first, sometimes; the rest keeps off them (nothing floats on paper that isn't there)
  const lay = mood !== 'empty' && r() < 0.45 ? fillRect(k, r, 'papers', x0, x1, z0, z1, floor, hMax, { max: 1, avoid }) : avoid;
  fillRect(k, r, pool, x0, x1, z0, z1, floor, hMax, { max, avoid: lay });
  if (!k.n) return;
  const grp = k.build(); grp.userData.noBake = true; grp.visible = st.k > 0.01; dr.add(grp);
  const prev = dr.userData.onMove; dr.userData.onMove = () => { if (prev) prev(); grp.visible = st.k > 0.01; };
}

// a locker (props.locker: 0.45 × 0.5 × 1.9, shelf at 1.2, door hinged at -x): coat on the hook, boots and a bag on the floor,
// things on the shelf, a photo on the inside of the door. Hiding lockers keep their floor and hook free.
const LOCKER_MOOD = {
  guard: [['guard', 4], ['worker', 1], ['empty', 1], ['ransacked', 1]], office: [['office', 4], ['personal', 2], ['empty', 1.2], ['ransacked', 0.8]],
  medical: [['nurse', 4], ['doctor', 2], ['empty', 1], ['ransacked', 1]], pharmacy: [['nurse', 3], ['doctor', 1], ['empty', 1]], lab: [['doctor', 4], ['worker', 1], ['empty', 1], ['ransacked', 1.5]],
  tech: [['worker', 5], ['empty', 1]], supply: [['worker', 3], ['storage', 3], ['empty', 1]], records: [['office', 4], ['storage', 1], ['empty', 1]],
  personal: [['personal', 3], ['office', 1], ['nurse', 1], ['worker', 1], ['empty', 1], ['ransacked', 1]], kitchen: [['personal', 2], ['storage', 1]],
};
const LK = {
  guard: { hang: ['uniform', 'jacket'], floor: [['boots', 3], ['gymbag', 1], ['thermos', 1]], shelf: [['torch', 2], ['radio', 1.2], ['mags', 2], ['cigs', 1.5], ['batteries', 1], ['thermos', 1], ['whisky', 0.6], ['coffee', 0.6]], door: ['pinup', 'photo1', 'cal'] },
  worker: { hang: ['jacket', 'jacket', 'hanger'], floor: [['boots', 3], ['lunchbox', 1.5], ['thermos', 1], ['hardhat', 1.5]], shelf: [['hardhat', 2], ['partsbox', 1.5], ['workgloves', 1.5], ['spray', 1], ['torch', 1], ['etape', 1], ['thermos', 1], ['lunchbox', 1]], door: ['pinup', 'cal', 'photo2'] },
  office: { hang: ['jacket', 'hanger'], floor: [['briefcase', 2], ['umbrella', 1.2], ['sneakers', 1]], shelf: [['book', 2], ['mags', 1.5], ['mug', 1.5], ['folders', 1.5], ['toiletry', 1], ['cassettes', 1], ['photo', 1]], door: ['photo1', 'photo2', 'cal', 'mirror'] },
  nurse: { hang: ['labcoat', 'jacket', 'hanger'], floor: [['sneakers', 3], ['gymbag', 1]], shelf: [['towel', 2], ['toiletry', 2], ['mags', 1.5], ['pillbottle', 1], ['mug', 1], ['gauze', 0.6], ['book', 1]], door: ['photo1', 'photo2', 'mirror'] },
  doctor: { hang: ['labcoat'], floor: [['briefcase', 1.5], ['sneakers', 1], ['umbrella', 0.6]], shelf: [['book', 2], ['steth', 1.5], ['notebook', 1.5], ['folders', 1.5], ['mug', 1], ['cassettes', 1]], door: ['photo1', 'chart', 'mirror'] },
  personal: { hang: ['jacket', 'hanger'], floor: [['sneakers', 1.5], ['gymbag', 1.5], ['boots', 1]], shelf: [['mags', 2], ['towel', 1.5], ['toiletry', 1.5], ['book', 1], ['mug', 1], ['cigs', 1], ['radio', 0.6]], door: ['photo1', 'photo2', 'pinup', 'mirror'] },
  storage: { hang: [], floor: [['partsbox', 1], ['bulbs', 1], ['can', 1], ['coffee', 1]], shelf: [['partsbox', 2], ['bulbs', 1.5], ['batteries', 1], ['gauze', 1], ['clipbox', 1], ['fusebox', 1], ['taperoll', 1]], door: [] },
};
const DOOR_ART = { pinup: 'pinup', photo1: 'photo1', photo2: 'photo2', cal: 'cal', chart: 'chart' };
export function fillLocker(area, st, L, o = {}) {
  const r = nextRng(), wp = L.group.getWorldPosition(new THREE.Vector3()), theme = themeAt(area, wp), moods = LOCKER_MOOD[theme] || LOCKER_MOOD.personal;
  let mood = pickW(moods, r); const hide = !!o.hide;
  const k = new Kit(); const X0 = -0.19, X1 = 0.19, Z0 = -0.215, Z1 = 0.205;
  if (mood === 'empty') { if (r() < 0.6) item(k, r, 'hanger', -0.02 + (r() - 0.5) * 0.06, 1.12, -0.17, 0); if (r() < 0.4) fillRect(k, r, [['papers', 1], ['cigs', 1], ['mug', 1]], X0, X1, Z0, Z1, 1.211, 0.5, { max: 1 }); }
  else {
    const ran = mood === 'ransacked'; if (ran) mood = pick(['personal', 'office', 'worker', 'nurse'], r); const S = LK[mood] || LK.personal;
    // the hook and what hangs from it (pushed against the back wall)
    let hung = false; if (!hide && S.hang.length && !ran && r() < 0.85) { const nm = pick(S.hang, r); item(k, r, nm, (r() - 0.5) * 0.03, 1.16, -0.17, (r() - 0.5) * 0.1); k.at(0, 0, 0).box(0.02, 0.03, 0.04, 0, 1.165, -0.205, 0x8a8a80); hung = nm !== 'hanger'; }
    // floor: in front of the coat (it hangs to ~0.4 m)
    if (!hide) { const zf0 = hung ? -0.1 : Z0; fillRect(k, r, S.floor, X0, X1, zf0, Z1, 0.036, hung ? 0.36 : 0.9, { max: ran ? 1 : 2 }); }
    // the shelf
    fillRect(k, r, S.shelf, X0, X1, Z0, Z1, 1.211, 0.6, { max: ran ? 1 : 2 + Math.floor(r() * 3) });
    if (ran) { // its things pulled out and dropped in the bottom of the locker
      if (!hide) { const nm = pickW(S.shelf, r), it = IT[nm]; if (it && it.h < 0.4) k.at((r() - 0.5) * 0.1, 0.036 + Math.min(it.w, it.d) / 2, (r() - 0.5) * 0.1, r() * 3, 0, Math.PI / 2 * (r() < 0.5 ? 1 : -1)), it.fn(k, r); }
      fillRect(k, r, 'papers', X0, X1, Z0, Z1, 0.036, 0.2, { max: 1 });
    }
    // inside of the door: a photo, a page from a calendar, a little mirror (built in the door's own space)
    if (S.door.length && r() < 0.8) {
      const dk = new Kit(), art = pick(S.door, r); dk.at(0.22, 0, -0.016);
      if (art === 'mirror') dk.box(0.11, 0.15, 0.004, 0, 1.45, -0.002, 0x8a8a80).box(0.095, 0.135, 0.002, 0, 1.45, -0.0045, 0xa8b8bc);
      else { const big = art === 'cal' || art === 'pinup' || art === 'chart'; const w = big ? 0.2 : 0.09, h = big ? 0.27 : 0.12; dk.box(w, h, 0.002, (r() - 0.5) * 0.04, 1.4 + (r() - 0.5) * 0.08, -0.001, 0xffffff, { lab: { nz: DOOR_ART[art] }, rz: (r() - 0.5) * 0.12 }); dk.box(0.02, 0.006, 0.003, 0, 1.4 + h / 2 - 0.004, -0.003, 0xd8c890); }
      const dg = dk.build(); dg.visible = false; L.door.add(dg); st.doorClutter = dg;
    }
  }
  if (!k.n && !st.doorClutter) return;
  const grp = k.n ? k.build() : null; if (grp) { grp.visible = false; L.group.add(grp); }
  // drawn only while the door is open (or Daniel is inside)
  area.onUpdate(() => { const v = L.door.rotation.y < -0.04 || st.hidden; if (grp && grp.visible !== v) grp.visible = v; if (st.doorClutter && st.doorClutter.visible !== v) st.doorClutter.visible = v; });
}

// cupboard / steel shelf boards: things from a pool along one board (x0..x1 at height y, depth zb..zf, headroom ch)
export function fillBoard(k, r, theme, x0, x1, y, zb, zf, ch, o = {}) {
  const pool = P[theme] || P.supply; return fillRect(k, r, pool, x0, x1, zb, zf, y, ch - 0.02, { max: o.max ?? 8, tries: 30, flip: false, rotP: 0.2 });
}
