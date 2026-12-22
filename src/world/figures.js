// The people of the story (and the Echo) as real 3D models: src/world/models/*.glb, one skeleton each, made in Blender
// (assets-src/characters). Every figure is a Group with .userData.rig, which poses it, changes its face, makes it walk,
// look at things and reach for exact points. Models are decoded once; figures share geometry, textures and materials.
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { clone as cloneSkinned } from 'three/examples/jsm/utils/SkeletonUtils.js';
import U_ELIZ from './models/elizabeth.glb?inline';
import U_ECHO1 from './models/echo-first.glb?inline';
import U_ECHO2 from './models/echo-final.glb?inline';
import U_SCI from './models/scientist.glb?inline';
import U_GUARD from './models/guard.glb?inline';
import U_DIR from './models/director.glb?inline';
import U_BOY from './models/little-daniel.glb?inline';
import U_DAN from './models/daniel.glb?inline';

// scale: heights in the game (m): Elizabeth 1.64, Echo 2.0 / 1.93 (stooped), scientist 1.79, guard 1.84, director 1.70, the boy 1.28
const SRC = {
  elizabeth: { url: U_ELIZ, scale: 1 }, 'echo-first': { url: U_ECHO1, scale: 0.98 }, 'echo-final': { url: U_ECHO2, scale: 0.985 },
  scientist: { url: U_SCI, scale: 1 }, guard: { url: U_GUARD, scale: 0.955 }, director: { url: U_DIR, scale: 1 }, 'little-daniel': { url: U_BOY, scale: 0.98 }, daniel: { url: U_DAN, scale: 1 },
};
const T = {}; // id -> { scene, mats, height }

// ---------- loading ----------
// the models are data URLs: decoded here, without a request, so they also load from the double-clicked index.html
function bytes(url) { const b = atob(url.slice(url.indexOf(',') + 1)), o = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) o[i] = b.charCodeAt(i); return o.buffer; }
const BLACK = {}; // silhouettes: the same shapes in near-black
function toGame(m) { // the game's look: matte Lambert surfaces, chunky texels
  const t = (map, near) => { if (!map) return null; map.anisotropy = 1; if (near) { map.magFilter = THREE.NearestFilter; map.minFilter = THREE.LinearMipmapNearestFilter; } else { map.magFilter = THREE.LinearFilter; map.minFilter = THREE.LinearMipmapLinearFilter; } return map; };
  const wet = /tears|lens/.test(m.name);
  const o = new THREE.MeshLambertMaterial({ color: m.color.clone(), map: t(m.map, true), normalMap: t(m.normalMap, false), side: m.side, transparent: m.transparent, opacity: m.opacity, alphaTest: m.alphaTest });
  if (m.normalMap) o.normalScale.copy(m.normalScale);
  if (/tears/.test(m.name)) o.emissive.set(0x5a6266);
  if (wet) o.depthWrite = false;
  o.name = m.name; return o;
}
function load(id) {
  return new Promise((ok) => {
    new GLTFLoader().parse(bytes(SRC[id].url), '', (g) => {
      SRC[id].url = null; const mats = new Map(), box = new THREE.Box3(); let h = 0;
      g.scene.traverse((o) => {
        if (!o.isMesh) return; const src = o.material; if (!mats.has(src)) mats.set(src, toGame(src)); o.material = mats.get(src); src.dispose();
        const wet = /tears|lens/.test(src.name); o.castShadow = !wet && !/lash|brow|eye|teeth/.test(src.name); o.receiveShadow = false; o.userData.wet = /tears/.test(src.name);
        if (!o.geometry.boundingBox) o.geometry.computeBoundingBox(); h = Math.max(h, o.geometry.boundingBox.max.y); o.raycast = () => {};
      });
      T[id] = { scene: g.scene, height: h }; ok(T[id]);
    }, (e) => { console.error('figure model', id, e); ok(null); });
  });
}
const waiting = {};
// one model after the other, a frame apart, while the title is on screen
export const figureReady = (id) => !!T[id];
export const figuresReady = (async () => { for (const id in SRC) { await new Promise((r) => setTimeout(r, 0)); await load(id); (waiting[id] || []).forEach((f) => f()); delete waiting[id]; } })();
export const FIGURES = Object.keys(SRC);
export const addFigure = (id, url, scale = 1) => { SRC[id] = { url, scale }; return load(id); }; // for tools/film.js

// ---------- skeleton ----------
// Bones rest with no rotation (their axes are the figure's own: +x its left, +y up, +z forward), so a rotation is "turn this
// part about the figure's axis". Pose lists use degrees about X (nod), Y (tilt to its left), Z (turn), applied in order.
const X = [1, 0, 0], Y = [0, 0, -1], Z = [0, 1, 0], D = Math.PI / 180;
const both = (f) => [...f('L', 1), ...f('R', -1)];
export const POSES = {
  stand: [],
  tilt: [['neck03', [Y, 7]], ['head', [Y, 15], [X, -4]], ['spine01', [Y, -3]]],
  wave: [['neck03', [Y, 7]], ['head', [Y, 15], [X, -4]], ['clavicleR', [Y, 8]], ['upperarm01R', [Y, 40], [X, -16]], ['lowerarm01R', [Y, 112], [X, -10]], ['wristR', [Z, -55], [Y, -16]]],
  reach: [['spine02', [X, 14]], ['neck01', [X, -6]], ['head', [X, -10], [Y, 8]], ...both((s, k) => [['upperarm01' + s, [X, -52 - 6 * k], [Z, -10 * k]], ['lowerarm01' + s, [X, -26 + 8 * k]], ['wrist' + s, [X, 14]]])],
  lunge: [['spine03', [X, 12]], ['spine02', [X, 14]], ['neck01', [X, -20]], ['neck03', [X, -12]], ['head', [X, -24], [Y, 13]], ...both((s, k) => [['clavicle' + s, [Y, 8 * k]], ['upperarm01' + s, [X, -96], [Z, -14 * k]], ['lowerarm01' + s, [X, -34]], ['wrist' + s, [X, -20]]])],
  howl: [['spine03', [X, -8]], ['spine02', [X, -12]], ['neck01', [X, -14]], ['head', [X, -26], [Y, 10]], ...both((s, k) => [['clavicle' + s, [Y, -6 * k]], ['upperarm01' + s, [Y, -38 * k], [X, 16]], ['lowerarm01' + s, [X, -14], [Y, -10 * k]], ['wrist' + s, [X, -34]]])],
  sink: [['neck01', [X, 10]], ['head', [X, 9]]],
  drive: [['spine05', [X, -8]], ...both((s, k) => [['upperleg01' + s, [X, -93], [Z, 5 * k]], ['lowerleg01' + s, [X, 58]], ['foot' + s, [X, 12]], ['clavicle' + s, [Z, 0]]])], // behind the wheel (Hands.seated)
  sit: [['spine05', [X, 4]], ...both((s, k) => [['upperleg01' + s, [X, -84], [Z, 4 * k]], ['lowerleg01' + s, [X, 82]], ['foot' + s, [X, 2]], ['upperarm01' + s, [X, -22], [Y, -3 * k]], ['lowerarm01' + s, [X, -22], [Z, -26 * k]], ['wrist' + s, [X, 10]]])],
};
const _q = new THREE.Quaternion(), _p = new THREE.Quaternion(), _pi = new THREE.Quaternion(), _w = new THREE.Quaternion(), _a = new THREE.Vector3(), _b = new THREE.Vector3(), _c = new THREE.Vector3(), _d = new THREE.Vector3(), _e = new THREE.Vector3(), _n = new THREE.Vector3(), _S = new THREE.Vector3(), _E = new THREE.Vector3(), _M = new THREE.Matrix4(), _M2 = new THREE.Matrix4(), _qh = new THREE.Quaternion(), _qf = new THREE.Quaternion();
const ease = (x) => (x <= 0 ? 0 : x >= 1 ? 1 : x * x * (3 - 2 * x));
const IDQ = new THREE.Quaternion();

export class Rig {
  constructor(fig, id) {
    this.fig = fig; this.id = id; this.b = {}; this.off = {}; this.par = {}; this.meshes = []; this.wet = []; this.tm = Math.random() * 20;
    this.cur = {}; this.from = {}; this.to = {}; this.pt = 1; this.pd = 0; this.poseName = 'stand';
    this.faceT = {}; this.faceV = {}; this.faceRate = 4; this.speaking = 0; this.still = false; this.sob = 0; this.breath = 1; this.blinks = true; this.ripple = 0;
    this.gait = 0; this.gaitT = 0; this.phase = 0; this.stride = 0.42; this.armSwing = 1; this.drop = 0; this.seat = null;
    this.head = { yaw: 0, pitch: 0, tilt: 0 }; this.eye = { yaw: 0, pitch: 0 }; this.ik = { L: null, R: null }; this.waving = 0;
  }
  attach(root) { // called once the model is there
    this.root = root; root.traverse((o) => { if (o.isBone) { this.b[o.name] = o; this.off[o.name] = o.position.clone(); this.par[o.name] = o.parent && o.parent.isBone ? o.parent.name : null; } if (o.isMesh) { this.meshes.push(o); if (o.userData.wet) this.wet.push(o); } });
    for (const n in this.b) { this.cur[n] = new THREE.Quaternion(); this.from[n] = new THREE.Quaternion(); this.to[n] = new THREE.Quaternion(); }
    const dir = (a, b) => this.restPos(b).sub(this.restPos(a));
    this.hand = {}; for (const s of ['L', 'R']) { const d = dir('wrist' + s, 'finger3_1' + s).normalize(), sd = dir('finger5_1' + s, 'finger2_1' + s); const palm = new THREE.Vector3().crossVectors(d, sd).normalize().multiplyScalar(s === 'L' ? 1 : -1);
      this.hand[s] = { d, palm, basis: new THREE.Matrix4().makeBasis(d, palm, new THREE.Vector3().crossVectors(d, palm)), len: dir('wrist' + s, 'finger3_1' + s).length() }; }
    this.leg = this.restPos('upperleg01L').y - 0.06; // hip to sole: how far a step of a given angle carries the body
    this.footY = Math.min(this.restPos('footL').y, this.restPos('footR').y);
    this.pose(this.poseName, 0); this.face(this.faceName || '', 0); this.update(0, true);
  }
  get ready() { return !!this.root; }
  restPos(n, out = new THREE.Vector3()) { out.set(0, 0, 0); for (let q = n; q; q = this.par[q]) out.add(this.off[q]); return out; }
  // figure-space rotation of a bone's parent, from a set of local rotations
  _parentQ(n, set, out) { out.identity(); for (let q = this.par[n]; q; q = this.par[q]) out.premultiply(set ? set[q] : this.b[q].quaternion); return out; }
  _turn(n, ax, deg, set) { const t = set ? set[n] : this.b[n] && this.b[n].quaternion; if (!t) return; this._parentQ(n, set, _p); _q.setFromAxisAngle(_a.fromArray(ax), deg * D); t.premultiply(_p).premultiply(_q).premultiply(_pi.copy(_p).invert()); }
  posOf(n, out = new THREE.Vector3()) { out.set(0, 0, 0); for (let q = n; q; q = this.par[q]) { out.applyQuaternion(this.b[q].quaternion).add(q === 'root' ? this.b.root.position : this.off[q]); } return out; }
  // where a point of a bone is in the world (the tip of the fingers, the palm, the mouth)
  worldOf(n, local, out = new THREE.Vector3()) { out.copy(local || _e.set(0, 0, 0)); if (this.b[n]) { this.b[n].updateWorldMatrix(true, false); this.b[n].localToWorld(out); } return out; }
  palmPoint(s, out = new THREE.Vector3()) { const h = this.hand && this.hand[s]; return this.worldOf('wrist' + s, h ? _e.copy(h.d).multiplyScalar(h.len * 0.85).addScaledVector(h.palm, 0.022) : null, out); }

  // ---------- commands ----------
  pose(name, sec = 0.6) {
    this.poseName = name; if (!this.ready) return; const set = this.to; for (const n in set) { this.from[n].copy(this.cur[n]); set[n].identity(); }
    for (const [n, ...rots] of POSES[name] || []) if (set[n]) for (const [ax, dg] of rots) this._turn(n, ax, dg, set);
    this.pt = 0; this.pd = sec; if (sec <= 0) { for (const n in set) this.cur[n].copy(set[n]); this.pt = 1; }
  }
  // face: '' neutral, 'cry', 'frozen', 'smile', 'scream', 'talk'; or an object of weights; sec: how long the change takes
  face(name, sec = 0.4) { this.faceName = name; this.faceT = typeof name === 'string' ? (name ? { [name]: 1 } : {}) : { ...name }; this.faceRate = sec > 0 ? 1 / sec : 1e6; if (sec <= 0) this.faceV = { ...this.faceT }; }
  // lay a hand on a world point: fingers along `dir`, palm toward `palm` (both in the figure's space); w eases in over `sec`
  arm(s, at, o = {}) { const was = this.ik[s]; this.ik[s] = { at, dir: o.dir ? new THREE.Vector3(...o.dir).normalize() : null, palm: o.palm ? new THREE.Vector3(...o.palm).normalize() : null, pole: new THREE.Vector3(...(o.pole || [s === 'L' ? 0.5 : -0.5, -1, -0.25])).normalize(), w: was ? was.w : 0, k: was ? was.k : 0, want: 1, sec: o.sec ?? 0.9, flat: o.flat ?? 0, curl: o.curl ?? 0, back: o.back ?? 0 }; }
  armDown(s, sec = 0.8) { const k = this.ik[s]; if (k) { k.want = 0; k.sec = sec; } }
  walk(on, stride) { this.gaitT = on ? 1 : 0; if (stride) this.stride = stride; }
  // the body moved `d` metres: the legs turn over exactly as fast as the floor goes by (no sliding feet); calls onStep('L'|'R')
  stride_(d) { return d / Math.max(0.05, this.leg * this.stride * this.fig.scale.x * 1.12); }
  advance(d) { if (!this.ready) return; const a = this.phase, b = (this.phase += this.stride_(d)); if (!this.onStep) return; const n = (x) => Math.floor((x - Math.PI / 2) / Math.PI); if (n(b) !== n(a)) this.onStep(n(b) % 2 ? 'R' : 'L'); }
  // the mouth moves while a voice line plays (Game.say with { mouth: rig })
  speak(done) { const k = (this._spk = (this._spk || 0) + 1); this.speakT = 1; Promise.resolve(done).catch(() => {}).then(() => { if (k === this._spk) this.speakT = 0; }); }

  // ---------- every frame ----------
  update(dt, force = false) {
    if (!this.ready || (this.still && !force)) return; const B = this.b, t = (this.tm += dt);
    // pose blend
    if (this.pt < 1) { this.pt = this.pd > 0 ? Math.min(1, this.pt + dt / this.pd) : 1; const k = ease(this.pt); for (const n in this.cur) this.cur[n].slerpQuaternions(this.from[n], this.to[n], k); }
    for (const n in B) B[n].quaternion.copy(this.cur[n]); B.root.position.copy(this.off.root);
    // breathing, sobbing
    const br = Math.sin(t * 1.35) * this.breath; if (this.breath) { this._turn('spine01', X, br * 0.4); this._turn('clavicleL', Y, -br * 0.5); this._turn('clavicleR', Y, br * 0.5); }
    if (this.sob > 0.001) { const a = Math.max(0, Math.sin(t * 2.1)) * this.sob, j = Math.sin(t * 17) * a; this._turn('spine01', X, 3 * this.sob + j * 0.7); this._turn('neck01', X, 4 * this.sob + j * 0.9); this._turn('clavicleL', Y, 1.6 * a + j); this._turn('clavicleR', Y, -1.6 * a - j); }
    // walking: thighs swing, knees bend on the way forward, ankles keep the soles level; arms and shoulders answer
    this.gait += (this.gaitT - this.gait) * (1 - Math.exp(-dt * 7)); if (this.gait < 0.004 && !this.gaitT) this.gait = 0;
    if (this.gait > 0) {
      const g = this.gait, A = this.stride / D, ph = this.phase;
      for (const [s, o] of [['L', 0], ['R', Math.PI]]) { const f = ph + o, th = Math.sin(f) * A * g, sw = Math.max(0, Math.cos(f)), kn = (8 + 58 * (this.stride / 0.42) * Math.pow(sw, 1.4)) * g;
        this._turn('upperleg01' + s, X, -th - 4 * g); this._turn('lowerleg01' + s, X, kn); this._turn('foot' + s, X, (th > 0 ? th * 0.2 : th * 0.5) - kn * 0.42); }
      const sw = Math.sin(ph) * g * this.armSwing; this._turn('upperarm01L', X, sw * A * 0.8); this._turn('upperarm01R', X, -sw * A * 0.8); this._turn('spine02', Z, -Math.sin(ph) * 5 * g); this._turn('spine05', Z, Math.sin(ph) * 4 * g);
    }
    // the Echo's wave
    if (this.waving > 0.001) this._turn('lowerarm01R', Y, Math.sin(t * 6.2) * 11 * this.waving);
    if (this.ripple) { const j = Math.sin(t * 31) * Math.max(0, Math.sin(t * 1.7) - 0.8) * 30 * this.ripple; this._turn('head', Y, j); this._turn('neck01', X, j * 0.35); }
    // head and eyes
    const H = this.head; if (H.yaw || H.pitch || H.tilt) { const y = H.yaw / D, p = H.pitch / D, k = H.tilt / D; this._turn('neck01', Z, y * 0.25); this._turn('neck03', Z, y * 0.3); this._turn('head', Z, y * 0.45); this._turn('neck03', X, p * 0.4); this._turn('head', X, p * 0.6); this._turn('neck03', Y, k * 0.35); this._turn('head', Y, k * 0.65); }
    if (this.eye.yaw || this.eye.pitch) for (const e of ['eyeL', 'eyeR']) if (B[e]) { this._turn(e, Z, this.eye.yaw / D); this._turn(e, X, this.eye.pitch / D); }
    // feet on the floor (or hips on the seat)
    if (this.seat !== null) B.root.position.y = this.seat; else { const y = Math.min(this.posOf('footL', _b).y, this.posOf('footR', _c).y); B.root.position.y += this.footY - y + this.drop; }
    for (const s of ['L', 'R']) this._arm(s, dt);
    this._faces(dt, t);
  }
  _faces(dt, t) {
    const V = this.faceV, tg = this.faceT, k = dt > 0 ? Math.min(1, dt * this.faceRate) : 1;
    for (const n in tg) if (!(n in V)) V[n] = 0; for (const n in V) { const d = (tg[n] || 0) - V[n]; V[n] += Math.sign(d) * Math.min(Math.abs(d), k); }
    const sp = (this.speaking += ((this.speakT || 0) - this.speaking) * Math.min(1, dt * 9)); const talk = sp > 0.01 ? sp * (0.25 + 0.75 * Math.abs(Math.sin(t * 7.3) * Math.sin(t * 4.1 + 1) + 0.25 * Math.sin(t * 13))) : 0;
    const bl = this.blinks && !(V.frozen > 0.4) ? Math.max(0, 1 - Math.abs(((t * 0.21) % 1) - 0.5) * 58) : 0;
    for (const o of this.meshes) { const dic = o.morphTargetDictionary; if (!dic) continue; const I = o.morphTargetInfluences;
      for (const n in dic) { let v = V[n] || 0; if (n === 'talk') v = Math.min(1, v + talk); else if (n === 'blink') v = v + (1 - v) * bl; // below 0: eyes held wider open
        else if (n === 'waveA') v = Math.cos(t * 7) * 0.9; else if (n === 'waveB') v = Math.sin(t * 7) * 0.9; I[dic[n]] = v; } }
    for (const o of this.wet) o.visible = (V.cry || 0) > 0.08;
  }
  // two-bone reach with an exact palm: shoulder and elbow bring the wrist there, the hand turns the asked way
  _arm(s, dt) {
    const K = this.ik[s]; if (!K) return; K.k = Math.max(0, Math.min(1, K.k + (K.want ? dt : -dt) / Math.max(0.01, K.sec))); K.w = ease(K.k); if (K.w <= 0) { if (!K.want) this.ik[s] = null; return; }
    const B = this.b, up = 'upperarm01' + s, lo = 'lowerarm01' + s, wr = 'wrist' + s, H = this.hand[s];
    const at = typeof K.at === 'function' ? K.at() : K.at; this.fig.updateWorldMatrix(true, false); _d.copy(at); this.fig.worldToLocal(_d); // palm target, figure space
    // the hand's orientation first: it says where the wrist is
    if (K.dir && K.palm) { _n.copy(K.palm).addScaledVector(K.dir, -K.palm.dot(K.dir)).normalize(); _M.makeBasis(K.dir, _n, _a.crossVectors(K.dir, _n)); _M2.copy(H.basis).transpose(); _qh.setFromRotationMatrix(_M.multiply(_M2)); } else { this._parentQ(wr, null, _qh); _qh.multiply(B[wr].quaternion); }
    _d.sub(_b.copy(H.d).multiplyScalar(H.len * 0.85).addScaledVector(H.palm, 0.012 + K.back).applyQuaternion(_qh));
    this.posOf(up, _S); const U = this.off[lo].length(), F = this.off[wr].length(); _a.subVectors(_d, _S); let d = _a.length(); _a.multiplyScalar(1 / Math.max(1e-5, d)); d = Math.max(0.1, Math.min(U + F - 1e-3, d));
    const x = (d * d + U * U - F * F) / (2 * d), h = Math.sqrt(Math.max(0, U * U - x * x)); _n.copy(K.pole).addScaledVector(_a, -K.pole.dot(_a)).normalize(); _E.copy(_S).addScaledVector(_a, x).addScaledVector(_n, h); _d.copy(_S).addScaledVector(_a, d);
    const aim = (n, child, dir) => { this._parentQ(n, null, _p); _w.copy(_p).multiply(B[n].quaternion); _b.copy(this.off[child]).normalize().applyQuaternion(_w); _q.setFromUnitVectors(_b, dir); _w.premultiply(_q); _pi.copy(_p).invert(); _qf.copy(_pi).multiply(_w); B[n].quaternion.slerp(_qf, K.w); };
    aim(up, lo, _c.subVectors(_E, _S).normalize());
    // after the blend the elbow is where it is: aim the forearm from there
    this.posOf(lo, _E); aim(lo, wr, _c.subVectors(_d, _E).normalize());
    // the wrist: half of the twist goes into the forearm, so the cuff does not wring
    this._parentQ(wr, null, _p); _pi.copy(_p).invert(); _qf.copy(_pi).multiply(_qh); // wanted local rotation
    if (K.dir) { _b.copy(this.off[wr]).normalize(); const tw = 2 * Math.atan2(_qf.x * _b.x + _qf.y * _b.y + _qf.z * _b.z, _qf.w), hw = Math.atan2(Math.sin(tw), Math.cos(tw)) * 0.5; _q.setFromAxisAngle(_b, hw * K.w); B[lo].quaternion.multiply(_q); this._parentQ(wr, null, _p); _pi.copy(_p).invert(); _qf.copy(_pi).multiply(_qh); B[wr].quaternion.slerp(_qf, K.w); }
    if (K.flat || K.curl) this._fingers(s, K.flat * K.w, K.curl * K.w);
  }
  // fingers: flat 0..1 straightens them, curl 0..1 closes them around something
  _fingers(s, flat, curl) {
    const H = this.hand[s], B = this.b; const hinge = _n.crossVectors(H.d, H.palm).normalize();
    for (let f = 2; f <= 5; f++) { const n1 = `finger${f}_1${s}`, d1 = _a.copy(this.off[`finger${f}_2${s}`]).normalize(); const st = _b.copy(d1).addScaledVector(H.palm, -d1.dot(H.palm)).normalize().lerp(H.d, 0.45).normalize(); _p.identity(); // in the hand's own frame
      for (let j = 1; j <= 3; j++) { const n = `finger${f}_${j}${s}`, bn = B[n]; if (!bn) continue; const dj = _c.copy(j < 3 ? this.off[`finger${f}_${j + 1}${s}`] : this.off[`finger${f}_3${s}`]).normalize(); _q.setFromUnitVectors(dj, st); if (curl) _q.premultiply(_w.setFromAxisAngle(hinge, curl * [0.7, 1.75, 2.5][j - 1])); _qf.copy(_p).invert().multiply(_q); bn.quaternion.slerp(_qf, Math.min(1, flat + (curl ? 1 : 0))); _p.multiply(bn.quaternion); }
      void n1; }
  }
}

// ---------- figures ----------
const live = new Set();
// o.dark: a black silhouette; o.pose; o.still: never moves by itself (no breathing: the figures of Scene 14); o.scale
export function makeFigure(id, o = {}) {
  const f = new THREE.Group(), rig = new Rig(f, id); f.userData.rig = rig; f.userData.S = SRC[id].scale; f.scale.setScalar(SRC[id].scale * (o.scale ?? 1)); rig.poseName = o.pose || 'stand'; rig.faceName = o.face || ''; if (o.still) { rig.breath = 0; rig.blinks = false; }
  const put = () => {
    const t = T[id]; if (!t) return; const root = cloneSkinned(t.scene); const R = t.height * 0.72, c = t.height * 0.5;
    root.traverse((m) => { if (!m.isMesh) return; m.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, c, 0), R); m.raycast = () => {}; if (o.dark) { m.material = dark(m.material); if (/tears|lens/.test(m.material.name)) m.visible = false; } });
    f.add(root); f.updateMatrixWorld(true); rig.attach(root); if (o.still) rig.still = true;
  };
  if (T[id]) put(); else (waiting[id] ||= []).push(put);
  live.add(f); return f;
}
function dark(m) { return (BLACK[m.uuid] ||= (() => { const b = new THREE.MeshLambertMaterial({ color: 0x050606, map: m.alphaTest ? m.map : null, alphaTest: m.alphaTest, side: m.side }); b.name = m.name; return b; })()); }
const seen = (o) => { for (let q = o; q; q = q.parent) if (!q.visible) return false; return true; };
export function tickFigures(dt) { for (const f of live) { if (!f.parent) continue; if (seen(f)) f.userData.rig.update(dt); } }
export function dropFigure(f) { live.delete(f); if (f.parent) f.parent.remove(f); }
// one of each model, for the shader prewarm (World.prewarmFigures); geometry and materials are shared with every later figure
export function sampleFigures() { return [...FIGURES.map((id) => [id, {}]), ['echo-first', { dark: true }]].filter(([id]) => T[id]).map(([id, o]) => { const f = makeFigure(id, o); live.delete(f); f.userData.rig.wet.forEach((m) => (m.visible = true)); return f; }); }
