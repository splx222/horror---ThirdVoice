// Daniel's arms + hands (first-person), pose blending, held items, flashlight beam.
import * as THREE from 'three';
import { mat, flat, boxGeo, tex } from './textures.js';

// ---- soft (non-snapped, smooth-filtered) materials so the hands read as organic, not as pixel blocks ----
const _soft = {};
function skinTex() {
  const c = document.createElement('canvas'); c.width = 128; c.height = 128; const x = c.getContext('2d');
  x.fillStyle = '#dcb096'; x.fillRect(0, 0, 128, 128);
  // uneven tone: warm and cool patches, then pores and fine hairs
  for (let i = 0; i < 90; i++) { const r = 6 + Math.random() * 18, cx = Math.random() * 128, cy = Math.random() * 128, g = x.createRadialGradient(cx, cy, 0, cx, cy, r), warm = Math.random() < 0.55;
    g.addColorStop(0, warm ? 'rgba(196,112,96,0.10)' : 'rgba(150,140,150,0.07)'); g.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = g; x.fillRect(cx - r, cy - r, r * 2, r * 2); }
  for (let i = 0; i < 900; i++) { x.fillStyle = `rgba(${120 + Math.random() * 40 | 0},${80 + Math.random() * 30 | 0},${64 + Math.random() * 20 | 0},${0.06 + Math.random() * 0.08})`; x.fillRect(Math.random() * 128, Math.random() * 128, 1, 1); }
  for (let i = 0; i < 10; i++) { x.strokeStyle = 'rgba(100,112,150,0.08)'; x.lineWidth = 1.6; x.beginPath(); x.moveTo(Math.random() * 128, 0); x.bezierCurveTo(Math.random() * 128, 40, Math.random() * 128, 80, Math.random() * 128, 128); x.stroke(); } // veins
  for (let i = 0; i < 60; i++) { x.strokeStyle = 'rgba(90,60,46,0.10)'; x.lineWidth = 0.7; const y = Math.random() * 128, x0 = Math.random() * 128; x.beginPath(); x.moveTo(x0, y); x.lineTo(x0 + 3 + Math.random() * 6, y + (Math.random() - 0.5) * 2); x.stroke(); } // fine creases
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; return t;
}
// the back of the hand: tendons fanning to the knuckles and darker knuckle skin (mapped on the palm mesh's top, u across, v along)
function dorsumTex() {
  const c = document.createElement('canvas'); c.width = 64; c.height = 64; const x = c.getContext('2d'); x.drawImage(_soft._skinTex.image, 0, 0, 64, 64);
  for (let i = 0; i < 4; i++) { const kx = 12 + i * 13.3; x.strokeStyle = 'rgba(255,236,220,0.10)'; x.lineWidth = 2.2; x.beginPath(); x.moveTo(32 + (kx - 32) * 0.35, 62); x.quadraticCurveTo(32 + (kx - 32) * 0.7, 30, kx, 6); x.stroke();
    x.strokeStyle = 'rgba(110,70,56,0.10)'; x.lineWidth = 1; x.beginPath(); x.moveTo(32 + (kx - 32) * 0.35 + 1.5, 62); x.quadraticCurveTo(32 + (kx - 32) * 0.7 + 1.5, 30, kx + 1.5, 6); x.stroke();
    const g = x.createRadialGradient(kx, 5, 0, kx, 5, 6); g.addColorStop(0, 'rgba(160,96,80,0.22)'); g.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = g; x.fillRect(kx - 6, 0, 12, 11); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}
function soft(key, o) {
  if (_soft[key]) return _soft[key];
  const m = new THREE.MeshLambertMaterial({ map: o.map || null, color: o.color, emissive: o.emissive ?? 0x000000, fog: false });
  // the flashlight is a hand's length from the hand: compress highlights (keeping the hue) so skin and cloth never burn to white
  m.onBeforeCompile = (sh) => { sh.fragmentShader = sh.fragmentShader.replace('#include <dithering_fragment>', `#include <dithering_fragment>
    { vec3 c = gl_FragColor.rgb; float mx = max(c.r, max(c.g, c.b)); if (mx > 0.5) gl_FragColor.rgb = c * ((0.5 + (mx - 0.5) * 0.22) / mx); }`); };
  m.customProgramCacheKey = () => 'handcap';
  return (_soft[key] = m);
}
function skinMat(color = 0xb08672) { return soft('skin' + color, { map: (_soft._skinTex ||= skinTex()), color, emissive: 0x1a0d08 }); }
function dorsumMat(color = 0xb08672) { skinMat(color); return soft('dorsum' + color, { map: (_soft._dorsum ||= dorsumTex()), color, emissive: 0x1a0d08 }); }
// Daniel's jacket: a worn brown canvas work jacket. Drawn at 64x128 with nearest filtering, so its weave and seams sit in the
// same chunky texel grid as the walls around it (u runs around the sleeve, v along it; the seam lies underneath at u = 0.5)
function jacketTex() {
  const W = 64, H = 128, c = document.createElement('canvas'); c.width = W; c.height = H; const x = c.getContext('2d'), im = x.createImageData(W, H), d = im.data;
  let seed = 7; const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  const wear = []; for (let i = 0; i < 9; i++) wear.push([rnd() * W, rnd() * H, 5 + rnd() * 10, rnd() < 0.6 ? 1 : -1]);
  for (let y = 0; y < H; y++) for (let X = 0; X < W; X++) {
    let v = 0.86 + (((X + y) % 3 === 0) ? 0.07 : 0) - (((X + 2 * y) % 5 === 0) ? 0.05 : 0) + (rnd() - 0.5) * 0.12; // twill + grain
    for (const [wx, wy, r, k] of wear) { const dd = Math.hypot(X - wx, (y - wy) * 0.6); if (dd < r) v += k * 0.1 * (1 - dd / r); }
    const sd = Math.abs(X - W / 2); if (sd < 1) v *= 0.55; else if (sd < 2.5) v *= 0.82; else if (sd < 3.5 && y % 4 < 2) v *= 1.12; // the seam and its stitching
    // creases: wavy dark folds bunched toward the cuff (v near 0) and the elbow (v near 1)
    const fv = y / H, wv = Math.sin(X / W * Math.PI * 4 + y * 0.7) * 1.5;
    if (fv < 0.3 || fv > 0.78) { const ph = (y + wv) % 7; if (ph < 1.2) v *= 0.62; else if (ph < 2.2) v *= 1.1; }
    const i = (y * W + X) * 4; d[i] = Math.min(255, 104 * v); d[i + 1] = Math.min(255, 96 * v); d[i + 2] = Math.min(255, 78 * v); d[i + 3] = 255;
  }
  x.putImageData(im, 0, 0);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.magFilter = THREE.NearestFilter; t.minFilter = THREE.LinearFilter; t.generateMipmaps = false; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.offset.x = 0.5; return t; // u 0.5 lies on top of the sleeve: turn the seam under it
}
function clothMat(color, emissive = 0x0a0906) { return soft('cloth' + color, { map: (_soft._jacket ||= jacketTex()), color, emissive }); }
// a sleeve section along -z from z0 (cuff end) to z1 (elbow/shoulder end): tapered, with folds that bunch toward both ends
function sleeveGeo(r0, r1, z0, z1, bunch = 1) {
  const L = z1 - z0, g = new THREE.CylinderGeometry(r1, r0, L, 16, 14, true); g.rotateX(Math.PI / 2); g.translate(0, 0, (z0 + z1) / 2);
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const X = p.getX(i), Y = p.getY(i), Z = p.getZ(i), a = Math.atan2(Y, X), f = (Z - z0) / L, ends = Math.max(0, 1 - f * 3.2) + Math.max(0, (f - 0.72) * 3.5);
    const k = 1 + bunch * (0.05 * ends * Math.sin(Z * 95 + a * 2) + 0.03 * Math.sin(a * 3 + Z * 28) + 0.02 * Math.sin(a * 7 - Z * 40)) - (Y < 0 ? 0.04 * Math.max(0, -Y / Math.hypot(X, Y)) : 0);
    p.setXYZ(i, X * k, Y * k, Z);
  }
  g.computeVertexNormals(); return g;
}
// a box whose edges and corners are rounded (smooth normals) — palm, wrist
function roundedBox(w, h, d, r, seg = 6) {
  const g = new THREE.BoxGeometry(w, h, d, seg, Math.max(2, seg >> 1), seg), p = g.attributes.position, n = g.attributes.normal, v = new THREE.Vector3(), q = new THREE.Vector3(), nn = new THREE.Vector3();
  const hx = w / 2 - r, hy = h / 2 - r, hz = d / 2 - r;
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i); q.set(Math.max(-hx, Math.min(hx, v.x)), Math.max(-hy, Math.min(hy, v.y)), Math.max(-hz, Math.min(hz, v.z)));
    nn.copy(v).sub(q); if (nn.lengthSq() > 1e-10) { nn.normalize(); v.copy(q).addScaledVector(nn, r); p.setXYZ(i, v.x, v.y, v.z); n.setXYZ(i, nn.x, nn.y, nn.z); }
  }
  return g;
}
const capsuleZ = (r, len) => { const g = new THREE.CapsuleGeometry(r, len, 4, 10); g.rotateX(-Math.PI / 2); return g; }; // axis along -z
// a finger bone: a capsule that tapers from r0 (at z 0) to r1 (at z -len), a little wider than thick, with a softer pad underneath
function bone(r0, r1, len, seg = 10) {
  const pts = []; const N = 4;
  for (let i = 0; i <= N; i++) { const a = -Math.PI / 2 + (i / N) * Math.PI / 2; pts.push(new THREE.Vector2(Math.max(1e-4, Math.cos(a) * r0), r0 + Math.sin(a) * r0 - r0)); }
  for (let i = 0; i <= N; i++) { const a = (i / N) * Math.PI / 2; pts.push(new THREE.Vector2(Math.max(1e-4, Math.cos(a) * r1), len + Math.sin(a) * r1 - r1 * 0.2)); }
  const g = new THREE.LatheGeometry(pts, seg); g.rotateX(-Math.PI / 2); // lathe axis +y -> -z
  const p = g.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i); p.setXY(i, x * 1.1, y < 0 ? y * 1.05 : y * 0.86); }
  g.computeVertexNormals(); return g;
}
// the palm: a soft pillow shape (superellipsoid), arched on the back, cupped in the palm, narrower at the wrist,
// thicker on the thumb side (thenar) and the little-finger edge; knuckle bumps on the back at the finger roots
function palmGeo(w, h, l) {
  const g = new THREE.SphereGeometry(1, 22, 16), p = g.attributes.position, uv = g.attributes.uv, v = new THREE.Vector3();
  const se = (q, e) => Math.sign(q) * Math.pow(Math.abs(q), e);
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i); let x = se(v.x, 0.55) * w / 2, y = se(v.y, 0.75) * h / 2, z = se(v.z, 0.5) * l / 2;
    const fz = (z + l / 2) / l;                                // 0 at the knuckles (-z), 1 at the wrist (+z)
    x *= 1 - 0.2 * fz * fz;                                    // narrower toward the wrist
    const ax = x / (w / 2);
    if (y > 0) y += 0.0035 * (1 - ax * ax) + 0.002 * fz;       // the back arches
    else { y += 0.0045 * (1 - ax * ax) * Math.sin(Math.PI * Math.min(1, fz * 1.2)); y -= 0.004 * Math.max(0, -ax) * fz * 2; y -= 0.0025 * Math.max(0, ax) * fz; } // cupped palm; thenar (thumb side, -x) and hypothenar pads
    // knuckle bumps
    for (let k = 0; k < 4; k++) { const kx = (-0.0285 + k * 0.019), d2 = ((x - kx) / 0.0095) ** 2 + ((z + l / 2 - 0.004) / 0.012) ** 2; if (y > 0 && d2 < 1) y += 0.0032 * (1 - d2) * (1 - d2); }
    p.setXYZ(i, x, y, z); uv.setXY(i, x / w + 0.5, 1 - (z / l + 0.5)); // top-projected uv: the dorsum texture lies on the back of the hand
  }
  g.computeVertexNormals(); return g;
}

const _q2 = new THREE.Quaternion(), _box = new THREE.Box3(), _b2 = new THREE.Box3(), _mi = new THREE.Matrix4(), _mm = new THREE.Matrix4(), _gp = new THREE.Vector3(), _hp = new THREE.Vector3(), _ep = new THREE.Vector3();
const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _sh = new THREE.Vector3(), _tg = new THREE.Vector3(), _up = new THREE.Vector3(0, 1, 0), _e = new THREE.Euler();
const sstep = (x) => x * x * (3 - 2 * x);
// arm proportions (m): shoulder (body frame, from the eye), upper arm, forearm (elbow to wrist), where the elbow and wrist sit on
// the forearm group's -z axis
const SHOULDER = [0.19, -0.25, 0.05], UPPER = 0.29, ELB = 0.06, WRIST = 0.37, FORE = WRIST - ELB;
const _u = new THREE.Vector3(), _n = new THREE.Vector3(), _S = new THREE.Vector3(), _E = new THREE.Vector3(), _f = new THREE.Vector3(), _W = new THREE.Vector3(), _zAxis = new THREE.Vector3(0, 0, 1), _qa = new THREE.Quaternion(), _pr = { p: null, r: null };

// p/r: arm root (mid-forearm) and its angles in camera space; hand: where the wrist goes (the forearm is then laid from
// the elbow, below and outside the view, to that point, so it never points straight up); aim: the hand's own orientation
// in camera space (pitch: fingers up, yaw, roll: negative turns the palm toward the middle)
const POSES = {
  rest:    { p: [0.30, -0.44, -0.26], r: [0.22, -0.22, 0.10] },
  low:     { p: [0.30, -0.62, -0.20], r: [0.05, -0.15, 0.08] },
  reach:   { p: [0.15, -0.28, -0.22], r: [0.62, -0.2, 0.0], hand: [0.13, -0.17, -0.44], aim: [0.12, 0.1, -0.55] },
  carry:   { p: [0.25, -0.36, -0.30], r: [0.45, -0.1, 0.0], aim: [-0.35, 0.3, -1.3] },
  flash:   { p: [0.25, -0.31, -0.34], r: [0.55, -0.1, 0.0], aim: [-0.14, 0.34, -1.35] },
  tape:    { p: [0.15, -0.24, -0.31], r: [0.7, -0.3, 0.0], hand: [0.12, -0.26, -0.43], aim: [0.6, -0.15, 3.05] },
  ear:     { p: [0.30, -0.04, -0.12], r: [1.75, 0.35, -0.55] },
  examine: { p: [0.17, -0.27, -0.22], r: [0.7, -0.3, 0.0], hand: [0.15, -0.2, -0.36], aim: [0.5, 0.35, -1.57] },
  hidden:  { p: [0.30, -0.95, -0.25], r: [0.0, 0.0, 0.0] },
  hug:     { p: [0.2, -0.32, -0.2], r: [0.5, -0.4, 0.0], hand: [0.2, -0.24, -0.33], aim: [0.15, -0.5, -1.2] },
  offer:   { p: [0.12, -0.32, -0.2], r: [0.6, -0.2, 0.0], hand: [0.11, -0.22, -0.4], aim: [0.3, 0.1, -2.7] },
  wheel:   { p: [0.13, -0.30, -0.34], r: [0.95, -0.45, 0.0] },
  knee:    { p: [0.20, -0.62, -0.22], r: [0.10, -0.30, 0.0] },
  push:    { p: [0.15, -0.26, -0.24], r: [0.62, -0.2, 0.0], hand: [0.14, -0.14, -0.45], aim: [1.2, 0.12, -0.2] },
  grab:    { p: [0.16, -0.29, -0.22], r: [0.6, -0.22, 0.0], hand: [0.15, -0.2, -0.42], aim: [0.1, 0.1, -1.25] },
  ready:   { p: [0.19, -0.33, -0.24], r: [0.55, -0.28, 0.05], hand: [0.15, -0.25, -0.4], aim: [-0.05, 0.15, -0.75] }, // in the car: the right hand off the wheel, toward the passenger seat
  // a carried thing brought up into view for a moment: the flashlight when its switch is pressed, the recorder when a tape goes in
  flashPeek: { p: [0.2, -0.3, -0.3], r: [0.5, -0.1, 0], hand: [0.155, -0.2, -0.43], aim: [-0.08, 0.22, -1.35] },
  tapePeek:  { p: [0.15, -0.3, -0.3], r: [0.6, -0.2, 0], hand: [0.15, -0.255, -0.46], aim: [0.42, -0.32, 2.85] },
};
// Outside the car the arms are not shown: these poses (idle, carrying, flashlight, tape) send the arm down out of view.
// Hands come into view only to act: reaching for something, opening a door, examining, the phone at the ear, hugging.
const HIDE = new Set(['rest', 'low', 'carry', 'flash', 'tape', 'knee', 'wheel', 'ready', 'hidden']);

// how closed the fingers are in each pose (0 open .. 1 gripping)
const GRIP = { flashPeek: 0.8, tapePeek: 0.32, ready: 0.3, rest: 0.22, low: 0.28, reach: 0.06, carry: 0.78, flash: 0.78, ear: 0.55, examine: 0.52, tape: 0.3, hidden: 0.2, hug: 0.1, offer: 0.04, wheel: 0.82, knee: 0.3, push: 0.0, grab: 0.88 };

export class Hands {
  constructor(G) {
    this.G = G; this.root = new THREE.Group(); G.player.camera.add(this.root); this.POSES = POSES; this.GRIP = GRIP; // exposed for the pose lab (tools/e2e/poselab.mjs)
    this.arms = {}; this.upper = {}; this.target = { L: 'rest', R: 'rest' }; this.cur = {}; this.peek = { L: null, R: null };
    this.held = { L: null, R: null }; this.visible = true; this.gesturing = { L: 0, R: 0 }; this.gTarget = { L: null, R: null };
    for (const side of ['L', 'R']) this._makeArm(side);
    this.cur.L = this._poseVals('rest', -1); this.cur.R = this._poseVals('rest', 1);
    this.anchor = { L: null, R: null }; this.bobT = 0; this.reach = null; this.reachLock = false; this.grasp = null; // grasp: an Object3D (child of the camera) the free hands hold by its side edges
    // a torso in the player's yaw frame, visible only when looking down, so the arms come out of a body instead of floating
    this.body = new THREE.Group(); G.scene.add(this.body);
    const jacket = clothMat(0x8a7e6c); const bm = (geo, x, y, z) => { const m = new THREE.Mesh(geo, jacket); m.position.set(x, y, z); m.frustumCulled = false; m.layers.set(1); this.body.add(m); return m; };
    bm(roundedBox(0.44, 0.6, 0.26, 0.08), 0, -0.47, 0.14);
    for (const x of [-1, 1]) { const sh = bm(new THREE.SphereGeometry(0.085, 12, 9), x * 0.235, -0.27, 0.12); sh.scale.set(1, 0.9, 1.1); }
    bm(new THREE.CylinderGeometry(0.05, 0.06, 0.12, 10), 0, -0.14, 0.1);
    G.player.camera.layers.enable(1);
    this.chest = new THREE.Object3D(); this.chest.position.set(0.12, -0.36, -0.3); G.player.camera.add(this.chest); // where carried things sound from (the tape recorder)
  }
  _poseVals(name, s) { const P = POSES[name] || POSES.rest; return { p: [P.p[0] * s, P.p[1], P.p[2]], r: [P.r[0], P.r[1] * s, P.r[2] * s] }; }
  _makeArm(side) {
    const s = side === 'R' ? 1 : -1;
    const g = new THREE.Group(); g.userData.s = s; const all = [];
    const M = (geo, m, x = 0, y = 0, z = 0, par = g) => { const me = new THREE.Mesh(geo, m); me.position.set(x, y, z); me.frustumCulled = false; me.renderOrder = 5; par.add(me); all.push(me); return me; };
    const skin = skinMat(), nail = soft('nail', { color: 0xf0d0c4, emissive: 0x2a1812 });
    // forearm sleeve: from the elbow (z = -ELB) to the cuff, tapered, the canvas bunched at both ends; a rounded elbow;
    // a cuff with a button. The upper arm (shoulder to elbow) is a separate mesh laid every frame (see _upperArm).
    const jacket = clothMat(0x9c9484);
    M(sleeveGeo(0.0385, 0.0485, -0.33, -ELB), jacket);
    { const el = M(new THREE.SphereGeometry(0.049, 14, 10), jacket, 0, -0.002, -ELB); el.scale.set(1, 0.96, 1.05); }
    { const cg = new THREE.CylinderGeometry(0.0395, 0.0405, 0.042, 16, 1, true); cg.rotateX(Math.PI / 2); M(cg, clothMat(0x6e6250), 0, 0, -0.337);
      const lip = new THREE.RingGeometry(0.028, 0.0395, 16); M(lip, clothMat(0x6e6250), 0, 0, -0.358).rotation.y = Math.PI;
      const bt = M(new THREE.CylinderGeometry(0.0045, 0.0045, 0.003, 8), soft('btn', { color: 0x2a2018 }), 0.039 * s, 0.004, -0.34); bt.rotation.z = Math.PI / 2; }
    // hand: everything skin lives in `sk`, mirrored for the left hand; held objects attach to `hand`
    const hand = new THREE.Group(); hand.position.set(0, 0, -WRIST); g.add(hand);
    const sk = new THREE.Group(); sk.scale.x = s; hand.add(sk);
    const dors = dorsumMat();
    // forearm skin between the cuff and the wrist (on the arm), the wrist itself (on the hand: it bends with it)
    { const fa = M(capsuleZ(0.025, 0.05), skin, 0, -0.002, -0.345); fa.scale.set(1.08, 0.88, 1); }
    { const wr = M(new THREE.SphereGeometry(1, 14, 10), skin, 0, -0.001, 0.006, sk); wr.scale.set(0.031, 0.019, 0.03); }
    M(palmGeo(0.083, 0.027, 0.096), dors, 0, 0, -0.04, sk);                                  // palm with knuckles
    // fingers: [x, splay, [segment lengths], radius, curl multiplier]
    const FING = [[-0.0285, 0.075, [0.039, 0.024, 0.02], 0.0091, 0.82], [-0.0095, 0.012, [0.043, 0.027, 0.021], 0.0093, 1.0], [0.0095, -0.045, [0.04, 0.025, 0.02], 0.0089, 1.05], [0.028, -0.1, [0.031, 0.019, 0.017], 0.0078, 1.15]];
    const fingers = FING.map(([fx, spl, L, r, km], fi) => {
      const root = new THREE.Group(); root.position.set(fx, 0.0015, -0.083); root.rotation.y = spl; sk.add(root);
      const joints = []; let par = root;
      for (let j = 0; j < 3; j++) {
        const jg = new THREE.Group(); if (j) jg.position.z = -L[j - 1]; par.add(jg);
        const r0 = r * (1 - j * 0.09), r1 = r * (1 - (j + 1) * 0.09) * (j === 2 ? 0.92 : 1);
        M(bone(r0, r1, L[j]), skin, 0, 0, 0, jg);
        if (j) { const kn = M(new THREE.SphereGeometry(1, 8, 6), skin, 0, r0 * 0.18, 0, jg); kn.scale.set(r0 * 1.08, r0 * 0.95, r0 * 1.05); } // the joint: no gap when it bends
        if (j === 2) { const n = M(new THREE.SphereGeometry(1, 10, 6), nail, 0, r1 * 0.74, -L[j] * 0.72, jg); n.scale.set(r1 * 0.78, r1 * 0.24, L[j] * 0.4); }
        joints.push(jg); par = jg;
      }
      return { joints, km, fi };
    });
    // thumb: metacarpal (the fleshy base, it moves with the thumb), then two bones; it sits low on the palm's side
    const troot = new THREE.Group(); troot.position.set(-0.026, -0.009, -0.006); sk.add(troot);
    { const mc = M(bone(0.0155, 0.0118, 0.038), skin, 0, 0, 0, troot); mc.scale.set(1.05, 1, 1); }
    const t1 = new THREE.Group(); t1.position.z = -0.036; troot.add(t1); M(bone(0.0112, 0.0102, 0.031), skin, 0, 0, 0, t1);
    { const kn = M(new THREE.SphereGeometry(1, 8, 6), skin, 0, 0.002, 0, t1); kn.scale.set(0.0118, 0.011, 0.012); }
    const t2 = new THREE.Group(); t2.position.z = -0.031; t1.add(t2); M(bone(0.0102, 0.0088, 0.027), skin, 0, 0, 0, t2);
    { const kn = M(new THREE.SphereGeometry(1, 8, 6), skin, 0, 0.0015, 0, t2); kn.scale.set(0.0106, 0.0098, 0.0105); }
    { const n = M(new THREE.SphereGeometry(1, 10, 6), nail, 0, 0.0068, -0.019, t2); n.scale.set(0.0072, 0.0022, 0.0115); }
    g.userData.hand = hand; g.userData.fingers = fingers; g.userData.thumb = { root: troot, t1, t2 }; g.userData.grip = 0.22; g.userData.fx = Math.random() * 10;
    this.root.add(g); this.arms[side] = g;
    g.position.set(0.3 * s, -0.9, -0.25);
    // upper arm: one unit long along +z (elbow at z 0, shoulder at z 1), stretched between the two each frame
    const ug = sleeveGeo(0.05, 0.058, 0, 1, 0.6); const up = new THREE.Mesh(ug, jacket); up.frustumCulled = false; up.renderOrder = 5; this.root.add(up); this.upper[side] = up;
  }
  // the shoulder in camera space: fixed to the body (the player's yaw), so looking down does not swing it behind the head
  _shoulder(s, out) {
    const P = this.G.player, pt = P.camera.rotation.x, c = Math.cos(pt), sn = Math.sin(pt), y = SHOULDER[1], z = SHOULDER[2];
    return out.set(SHOULDER[0] * s, y * c + z * sn, -y * sn + z * c);
  }
  // two-bone arm: the elbow for a wrist at W (camera space), bending down and outward like a real arm
  _solve(s, W, S, E) {
    _u.subVectors(W, S); const d0 = _u.length(); if (d0 < 1e-5) _u.set(0, 0, -1); else _u.multiplyScalar(1 / d0);
    const d = Math.max(0.12, Math.min(UPPER + FORE - 1e-4, d0));
    const a = (d * d + UPPER * UPPER - FORE * FORE) / (2 * d), h = Math.sqrt(Math.max(0, UPPER * UPPER - a * a));
    const P = this.G.player, pt = P.camera.rotation.x, c = Math.cos(pt), sn = Math.sin(pt); _n.set(0.6 * s, -1 * c + 0.2 * sn, 1 * sn + 0.2 * c); // pole: down, out, a little back (body frame)
    _n.addScaledVector(_u, -_n.dot(_u)); if (_n.lengthSq() < 1e-6) _n.set(s, 0, 0); _n.normalize();
    return E.copy(S).addScaledVector(_u, a).addScaledVector(_n, h);
  }
  // the arm (forearm) root and angles that put the wrist at W: [p, r] with the forearm from the solved elbow to W
  _armFor(s, W, out) {
    this._shoulder(s, _S); this._solve(s, W, _S, _E); _f.subVectors(W, _E); if (_f.lengthSq() < 1e-8) _f.set(0, 0, -1); _f.normalize();
    out.p = [_E.x - _f.x * ELB, _E.y - _f.y * ELB, _E.z - _f.z * ELB]; out.r = [Math.atan2(_f.y, -_f.z), Math.asin(Math.max(-1, Math.min(1, -_f.x))), 0];
    return out;
  }
  // lay the upper arm from the shoulder to wherever the elbow of the forearm is now
  _upperArm(side, arm) {
    const up = this.upper[side], s = side === 'R' ? 1 : -1; up.visible = arm.visible && this.root.visible; if (!up.visible) return;
    this._shoulder(s, _S); _E.set(0, 0, -ELB).applyQuaternion(arm.quaternion).add(arm.position);
    _f.subVectors(_S, _E); const L = Math.max(0.05, _f.length()); _f.multiplyScalar(1 / L);
    up.position.copy(_E); up.quaternion.setFromUnitVectors(_zAxis, _f); up.scale.set(1, 1, L);
  }
  // finger curl from a grip amount (0 open .. 1 closed); the relaxed hand always keeps a little curl and breathes slightly
  _fingers(arm, grip, t, tr) {
    const U = arm.userData, ph = U.fx;
    U.fingers.forEach(({ joints, km, fi }) => {
      const w = Math.sin(t * 0.8 + ph + fi * 0.9) * 0.025 + Math.sin(t * 41 + fi * 2.1 + ph) * 0.012 * tr * 3;
      const g = Math.max(0, Math.min(1, grip * km));
      joints[0].rotation.x = -(0.10 + g * 1.05) + w; joints[1].rotation.x = -(0.14 + g * 1.5) + w * 1.4; joints[2].rotation.x = -(0.08 + g * 0.95) + w;
    });
    const T = U.thumb, g = Math.min(1, grip * 1.05);
    T.root.rotation.set(0.12 - g * 0.7, 0.58 - g * 0.9, -0.5 - g * 0.7); T.t1.rotation.x = -(0.08 + g * 0.4); T.t2.rotation.x = -(0.08 + g * 0.5); // a gripping thumb folds over the fingers
  }
  // where the arm root must be so that the grip point of this hand sits on the grasped object's side edge (camera space)
  _graspPoint(side, arm) {
    const o = this.grasp; if (!o || this.target[side] !== 'examine' || (this.reach && this.reach.side === side)) return null;
    if (this._hv(side)) return false;                         // this hand keeps what it holds
    if (this.mode === 'car' && side === 'L') return false;     // in the car: one hand (the right), the left stays on the wheel
    const cam = this.G.player.camera; o.updateMatrixWorld(true); _mi.copy(cam.matrixWorld).invert(); _box.makeEmpty();
    o.traverse((m) => { if (m.isMesh && m.visible) { if (!m.geometry.boundingBox) m.geometry.computeBoundingBox(); _b2.copy(m.geometry.boundingBox).applyMatrix4(_mm.multiplyMatrices(_mi, m.matrixWorld)); _box.union(_b2); } });
    if (_box.isEmpty()) return false;
    const wide = _box.max.x - _box.min.x > 0.13 && this.mode !== 'car', other = side === 'R' ? 'L' : 'R', otherFree = !this._hv(other);
    if (!wide && side === 'L' && otherFree) return false;      // a small item: one hand (the right one if it is free)
    const cy = (_box.min.y + _box.max.y) / 2 + (_box.max.y - _box.min.y) * 0.04, cz = (_box.min.z + _box.max.z) / 2;
    _ep.set(side === 'R' ? _box.max.x - 0.006 : _box.min.x + 0.006, cy, cz);
    return this._place(side, arm, _ep, -0.022, -0.072);
  }
  // arm root + forearm angles that put a point of the hand (hand-local 0, gy, gz) at camera-space point `ep`;
  // the forearm comes up from below and outside (where the elbow is), so the wrist bends only a little
  _place(side, arm, ep, gy = 0, gz = 0) {
    const s = side === 'R' ? 1 : -1, hand = arm.userData.hand;
    _gp.set(0, gy, gz).applyQuaternion(hand.quaternion).applyQuaternion(arm.quaternion); _W.subVectors(ep, _gp); // the wrist
    const o = this._armFor(s, _W, {}); return o;
  }
  // the held object that is drawn (the flashlight and the tape recorder are carried out of view)
  _hv(side) { const o = this.held[side]; return o && !o.userData.stow ? o : null; }
  get mode() { return this.G.player.seat && !this.forceWalk ? 'car' : 'walk'; }
  pose(side, name) { if (side === 'B') { this.target.L = name; this.target.R = name; } else this.target[side] = name; }
  both(name) { this.target.L = name; this.target.R = name; }
  hold(side, obj, pos = [0, 0, -0.06], rot = [0, 0, 0]) {
    this.release(side); this.held[side] = obj; const hand = this.arms[side].userData.hand;
    obj.position.set(...pos); obj.rotation.set(...rot); hand.add(obj); obj.traverse((m) => { if (m.isMesh) { m.frustumCulled = false; m.renderOrder = 6; } });
    if (obj.userData.stow) obj.visible = false;
  }
  release(side) { const o = this.held[side]; if (o && o.parent) o.parent.remove(o); this.held[side] = null; }
  // temporary pose (e.g. reach to open a door), then back
  async gesture(side, name, sec = 0.4) {
    const prev = this.target[side]; this.target[side] = name;
    await new Promise((r) => setTimeout(r, sec * 1000)); if (this.target[side] === name) this.target[side] = prev;
  }
  setVisible(v) { this.root.visible = v; }
  // bring what this hand carries (out of view) up into view for `sec` seconds, then lower it again
  peekFor(side, pose, sec = 0.8) { this.peek[side] = { pose, until: this.G.time + sec }; }
  // while seated: keep a hand on a world point (the steering wheel rim); fn() returns that point, null releases it.
  // If the point leaves the reachable area in front of the camera (the player looks far aside), that hand drops to the lap.
  setAnchor(side, fn) { if (side === 'B') { this.anchor.L = fn; this.anchor.R = fn; } else this.anchor[side] = fn; }
  // procedural arm IK: the hand tip goes to R.fn() (a world point), blended by R.w
  _ik(R, arm, s, dt) {
    const tw = R.want && R.go ? 1 : 0; R.w += Math.max(-dt / 0.42, Math.min(dt / 0.42, tw - R.w));
    if (R.w <= 0.0005) return;
    const cam = this.G.player.camera; cam.updateMatrixWorld(true); _tg.copy(R.fn()); cam.worldToLocal(_tg);
    if (R.shake > 0) { R.shake -= dt; _tg.x += Math.sin(this.G.time * 70) * 0.012; _tg.y += Math.sin(this.G.time * 53) * 0.01; }
    // a slight arc: the hand rises a little on the way
    const e = sstep(Math.min(1, R.w)); _tg.y += Math.sin(Math.min(1, R.w) * Math.PI) * 0.035;
    // the wrist sits behind the fingertip by the hand's own length (in its current orientation)
    const hand = arm.userData.hand; _gp.set(0, -0.005, -0.1).applyQuaternion(hand.quaternion).applyQuaternion(R.q || arm.quaternion); _W.subVectors(_tg, _gp);
    const o = this._armFor(s, _W, _pr); _e.set(o.r[0], o.r[1], 0); _qa.setFromEuler(_e); R.q = (R.q || new THREE.Quaternion()).copy(_qa);
    _tg.set(o.p[0], o.p[1], o.p[2]); arm.position.lerp(_tg, e); arm.quaternion.slerp(_qa, e);
    if (arm.scale.z !== 1) arm.scale.z = 1;
  }
  // a short touch with one hand (a switch, a key, a mirror, someone's hand): reach the world point, hold, come back.
  // Does nothing while an interaction already uses the hands. o.aim: the hand's orientation in camera space.
  async touch(side, at, hold = 0.4, o = {}) {
    const G = this.G; if (this.reach && !this.reach.touch && this.reach.want) return;
    const fn = typeof at === 'function' ? at : () => at;
    const R = { fn, side, w: 0, go: true, want: 1, shake: 0, touch: true, aim: o.aim || null }; this.reach = R;
    try { const t0 = G.time; await G.until(() => R.w >= 0.97 || this.reach !== R || G.time - t0 > 1.6); await G.wait(hold); }
    catch (e) { /* the scene changed */ }
    finally { if (this.reach === R) R.want = 0; }
  }

  update(dt) {
    const G = this.G, P = G.player, t = G.time;
    const mode = this.mode, car = mode === 'car';
    // the torso is drawn only in the car (outside, looking down shows no body)
    this.body.visible = car && this.root.visible;
    if (this.body.visible) { const cp = P.camera.getWorldPosition(_tg), yw = P.yaw; this.body.position.set(cp.x, cp.y, cp.z); this.body.rotation.y = yw; }
    // in the car: looking toward the passenger seat takes the right hand off the wheel; it then follows the view
    let lookRight = false; if (car && P.seat) { const d = Math.atan2(Math.sin(P.yaw - P.seat.yaw), Math.cos(P.yaw - P.seat.yaw)); lookRight = d < -0.42; }
    const bobAmt = Math.min(1, P.speed / 2) * (P.running ? 1.6 : 1);
    this.bobT += P.speed * dt * (P.running ? 2.5 : 3.3);
    const tr = P.tremor;
    for (const side of ['L', 'R']) {
      const s = side === 'R' ? 1 : -1, arm = this.arms[side], c = this.cur[side];
      const reaching = !!(this.reach && this.reach.side === side);
      let tName = this.target[side]; if (car && side === 'L' && tName === 'examine') tName = 'wheel'; // the left hand keeps the wheel while the right one holds the item
      const pk = this.peek[side], peeking = !!(pk && t < pk.until && !car && !reaching && !G.examining && this.held[side]); if (pk && t >= pk.until) this.peek[side] = null;
      let gs = peeking ? null : this._graspPoint(side, arm), pname = peeking ? pk.pose : gs === false ? (this._hv(side) ? (G.flashlight && G.flashlight.on ? 'flash' : 'carry') : (car && side === 'L' ? tName : 'low')) : tName;
      { const ho = this.held[side]; if (ho && ho.userData.stow) ho.visible = peeking && c.p[1] > -0.62; } // a carried thing shows only while it is brought up
      if (car && side === 'R' && lookRight && !reaching && !gs && ['wheel', 'low', 'rest', 'carry', 'flash', 'tape'].includes(pname)) pname = 'ready';
      if (!car && HIDE.has(pname) && !this._hv(side) && !gs) pname = 'hidden';
      let tgt = this._poseVals(pname, s), PP = POSES[pname], an = null;
      const anf = this.anchor[side];
      if (anf && P.seat && !gs && !this._hv(side) && pname !== 'ready' && ['wheel', 'low', 'rest', 'carry', 'flash', 'tape'].includes(tName) && !reaching) { // things carried out of view do not keep a hand off the wheel
        P.camera.updateMatrixWorld(true); _ep.copy(anf()); P.camera.worldToLocal(_ep);
        if (_ep.z < -0.12 && _ep.y < 0.05 && _ep.length() < 0.75 && Math.abs(_ep.x) < 0.5) { an = this._place(side, arm, _ep, -0.022, -0.072); pname = 'wheel'; }
        else { pname = 'low'; tgt = this._poseVals('low', s); PP = POSES.low; }
      }
      if (an) { tgt.p = an.p; tgt.r = an.r; }
      else if (gs) { tgt.p = gs.p; tgt.r = gs.r; }
      else if (PP && PP.hand && !(this.reach && this.reach.side === side)) { _ep.set(PP.hand[0] * s, PP.hand[1], PP.hand[2]); const pl = this._place(side, arm, _ep); tgt.p = pl.p; tgt.r = pl.r; } // poses given by where the hand is
      const k = 1 - Math.exp(-dt * 9);
      for (let i = 0; i < 3; i++) { c.p[i] += (tgt.p[i] - c.p[i]) * k; c.r[i] += (tgt.r[i] - c.r[i]) * k; }
      const ph = side === 'R' ? 0 : Math.PI;
      const sway = Math.sin(t * 1.3 + ph) * 0.004;
      arm.position.set(
        c.p[0] + Math.cos(this.bobT * 0.5 + ph) * 0.012 * bobAmt + Math.sin(t * 36 + ph) * 0.004 * tr * 3,
        c.p[1] + Math.sin(this.bobT + ph) * 0.016 * bobAmt + sway + Math.sin(t * 43 + ph) * 0.004 * tr * 3,
        c.p[2]);
      arm.rotation.set(c.r[0] + Math.sin(t * 38 + ph) * 0.02 * tr * 3, c.r[1], c.r[2] + Math.sin(t * 33 + ph) * 0.02 * tr * 3);
      const gt = Math.max(GRIP[pname] ?? 0.22, this._hv(side) ? 0.5 : 0); arm.userData.grip += (gt - arm.userData.grip) * (1 - Math.exp(-dt * 10));
      { const R0 = this.reach; let g = arm.userData.grip;
        if (R0 && R0.side === side && R0.w > 0.2) { R0.g = R0.g ?? 0.1; const want = R0.want && R0.w > 0.93 ? (R0.grip ?? 0.55) : 0.08; R0.g += (want - R0.g) * (1 - Math.exp(-dt * (want > R0.g ? 9 : 14))); g = R0.g; }
        this._fingers(arm, g, t, tr); }
      const R = this.reach;
      // wrist: poses with `aim` keep the hand pointing that way in camera space whatever the forearm does
      { const P0 = POSES[pname] || POSES.rest, A = R && R.side === side ? R.aim : P0.aim; if (A) { _e.set(A[0], A[1] * s, A[2] * s); _q.setFromEuler(_e); _q2.copy(arm.quaternion).invert().multiply(_q); } else _q2.identity(); arm.userData.hand.quaternion.slerp(_q2, 1 - Math.exp(-dt * 10)); }
      if (R && R.side === side) this._ik(R, arm, s, dt);
      else if (arm.scale.z !== 1) arm.scale.z = 1;
      // outside the car an arm that has gone down out of view is not drawn at all
      arm.visible = car || pname !== 'hidden' || c.p[1] > -0.8 || !!(R && R.side === side && R.w > 0.001);
      this._upperArm(side, arm);
    }
    if (this.reach && !this.reach.want && this.reach.w <= 0.001) { this.arms[this.reach.side].scale.z = 1; this.reach = null; }
  }
}

export class Flashlight {
  constructor(G) {
    this.G = G; this.on = false; this.has = false; this.flicker = 0; this.forceOff = false; this.dead = 0;
    // held mesh
    const g = new THREE.Group();
    const body = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.026, 0.2, 8), mat('metalDark', { color: 0x889088 })); body.rotation.x = Math.PI / 2;
    const head = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.028, 0.06, 8), mat('metalDark', { color: 0x666c66 })); head.rotation.x = Math.PI / 2; head.position.z = -0.12;
    this.lens = new THREE.Mesh(new THREE.CircleGeometry(0.036, 8), new THREE.MeshBasicMaterial({ color: 0x222222 })); this.lens.position.z = -0.151; this.lens.rotation.y = Math.PI;
    const btn = new THREE.Mesh(boxGeo(0.014, 0.012, 0.025, 1), flat(0xaa4430)); btn.position.set(0, 0.026, -0.02);
    g.add(body, head, this.lens, btn); this.mesh = g; g.userData.stow = true; // carried out of view: only its beam and click are seen/heard
    // beam rig (lagging sway)
    this.rig = new THREE.Group(); G.scene.add(this.rig);
    this.spot = new THREE.SpotLight(0xfff0d0, 0, 22, 0.52, 0.55, 1.15); this.spot.castShadow = true;
    this.spot.shadow.mapSize.set(512, 512); this.spot.shadow.camera.near = 0.12; this.spot.shadow.camera.far = 20; this.spot.shadow.bias = -0.0015; this.spot.shadow.radius = 2;
    this.target = new THREE.Object3D(); this.target.position.set(0, 0, -6); this.rig.add(this.target);
    this.spot.position.set(0.16, -0.14, -0.06); this.spot.target = this.target; this.rig.add(this.spot);
    this.base = 28;
    this.onTime = 0;
  }
  give() { this.has = true; this.G.hands.hold('R', this.mesh, [0, -0.028, -0.1], [0, 0, 0]); this.G.hands.pose('R', 'carry'); }
  toggle(force) {
    if (!this.has) return;
    if (this.forceOff) { if (force === undefined) this.G.audio.play('flashlightClick', { vol: 0.5, rand: 0.05 }); return; } // dead: the switch clicks, nothing happens
    const on = force !== undefined ? force : !this.on; if (on === this.on) return;
    this.on = on; this.G.audio.play('flashlightClick', { vol: 0.5, rand: 0.05 });
    this.lens.material.color.set(on ? 0xfff5d0 : 0x222222);
    this.G.hands.pose('R', on ? 'flash' : 'carry'); if (!this.G.examining && !this.G.player.seat) this.G.hands.peekFor('R', 'flashPeek', 0.7); // the hand comes up, the thumb clicks, it goes down
    this.G.onFlashlight && this.G.onFlashlight(on);
  }
  update(dt) {
    const G = this.G, cam = G.player.camera;
    this.rig.position.copy(cam.position); this.rig.quaternion.slerp(cam.quaternion, 1 - Math.exp(-dt * 16));
    // the beam starts at the lens of the flashlight in hand (not behind the hand, which lit the fingers from 10 cm away)
    if (this.has && this.mesh.parent && this.mesh.visible) { this.rig.updateMatrixWorld(true); this.lens.getWorldPosition(_tg); this.rig.worldToLocal(_tg); _tg.z -= 0.03;
      if (_tg.z < -0.2 && _tg.z > -1.3 && Math.abs(_tg.x) < 0.6 && Math.abs(_tg.y) < 0.6) this.spot.position.lerp(_tg, 1 - Math.exp(-dt * 20)); }
    else this.spot.position.lerp(_tg.set(0.15, -0.17, -0.12), 1 - Math.exp(-dt * 10)); // held at the chest, out of view
    let I = this.on && !this.forceOff ? this.base : 0;
    if (this.on) {
      this.onTime += dt; G.model.flashOnTime += dt;
      this.dead -= dt; if (this.flicker > 0) { this.flicker -= dt; I *= Math.random() < 0.5 ? 0.1 : 0.9; }
      if (Math.random() < 0.0009) this.flicker = 0.3;
    }
    this.spot.intensity += (I - this.spot.intensity) * (1 - Math.exp(-dt * 40));
    this.spot.shadow.autoUpdate = this.spot.intensity > 0.02; // no shadow pass while the beam is off (castShadow itself never changes: that would recompile)
    // never toggle .visible (would recompile every shader); instead collapse the shadow frustum while off
    const far = this.spot.intensity > 0.5 ? 20 : 0.3;
    if (this.spot.shadow.camera.far !== far) { this.spot.shadow.camera.far = far; this.spot.shadow.camera.updateProjectionMatrix(); }
  }
  flickerFor(sec) { this.flicker = sec; }
}
