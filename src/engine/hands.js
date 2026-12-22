// Daniel's arms + hands (first-person), pose blending, held items, flashlight beam.
import * as THREE from 'three';
import { mat, flat, boxGeo, tex } from './textures.js';
import { armReady, buildArm, seatedBody, BEAM } from './arms.js';

const _q2 = new THREE.Quaternion(), _box = new THREE.Box3(), _b2 = new THREE.Box3(), _mi = new THREE.Matrix4(), _mm = new THREE.Matrix4(), _gp = new THREE.Vector3(), _hp = new THREE.Vector3(), _ep = new THREE.Vector3();
const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _sh = new THREE.Vector3(), _tg = new THREE.Vector3(), _up = new THREE.Vector3(0, 1, 0), _e = new THREE.Euler();
const sstep = (x) => x * x * (3 - 2 * x), lerp = (a, b, k) => a + (b - a) * k, wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));
const _x = new THREE.Vector3(), _y = new THREE.Vector3(), _xAxis = new THREE.Vector3(1, 0, 0);
// per finger (index .. little): how eagerly it closes, its curl at rest, how far its splay is drawn in when open, its lean when closed
const CURL = [[0.88, 0.09, -0.07, 0.07], [1.0, 0.09, 0, 0.02], [1.04, 0.11, 0.04, -0.05], [1.1, 0.14, 0.1, -0.12]];
// points of the hand (hand space): what a touch lands on, and where a held edge lies between the thumb and the fingers
export const TOUCH = [0, -0.007, -0.122], GRASP = [-0.027, -0.094], PALM_Z = -0.018; // PALM_Z: held objects sit this much further into the longer hand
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
  ear:     { p: [0.30, -0.3, -0.2], r: [1.3, 0.3, 0], hand: [0.22, -0.08, 0.04], aim: [1.35, 0.1, -1.35] }, // the receiver at the ear: the hand is beside the head, the forearm at the edge of the view
  examine: { p: [0.17, -0.27, -0.22], r: [0.7, -0.3, 0.0], hand: [0.15, -0.2, -0.36], aim: [0.5, 0.35, -1.57] },
  hidden:  { p: [0.30, -0.95, -0.25], r: [0.0, 0.0, 0.0] },
  hug:     { p: [0.2, -0.32, -0.2], r: [0.5, -0.4, 0.0], hand: [0.2, -0.36, -0.44], aim: [0.1, 0.55, -1.25] }, // round her back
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
    this.arms = {}; this.load = armReady; this.THUMB = { open: [0, 0.12, -0.1, 0.12, 0.1], closed: [-0.08, -0.24, 0.6, 0.5, 0.75] }; this.target = { L: 'rest', R: 'rest' }; this.cur = {}; this.peek = { L: null, R: null };
    this.held = { L: null, R: null }; this.visible = true; this.gesturing = { L: 0, R: 0 }; this.gTarget = { L: null, R: null };
    for (const side of ['L', 'R']) this._makeArm(side);
    this.cur.L = this._poseVals('rest', -1); this.cur.R = this._poseVals('rest', 1);
    this.anchor = { L: null, R: null }; this.bobT = 0; this.reach = null; this.reachLock = false; this.grasp = null; // grasp: what the hands hold up to look at (see _graspPoint)
    // in the car he has a body: his own model in the driver's seat, without the head and arms (those are the first-person ones)
    this.body = new THREE.Group(); this.body.visible = false; G.scene.add(this.body); this.seated = null;
    this.chest = new THREE.Object3D(); this.chest.position.set(0.12, -0.36, -0.3); G.player.camera.add(this.chest); // where carried things sound from (the tape recorder)
  }
  _poseVals(name, s) { const P = POSES[name] || POSES.rest; return { p: [P.p[0] * s, P.p[1], P.p[2]], r: [P.r[0], P.r[1] * s, P.r[2] * s] }; }
  _makeArm(side) {
    // the groups the poses move: the forearm (elbow at z -ELB, wrist at z -WRIST) and the hand on it; held objects attach to `hand`.
    // The model (arms.js) hangs on them as soon as it is decoded
    const s = side === 'R' ? 1 : -1, g = new THREE.Group(), hand = new THREE.Group(); hand.position.set(0, 0, -WRIST); g.add(hand);
    Object.assign(g.userData, { s, hand, grip: 0.22, thumb: 0.22, fx: Math.random() * 10, m: null });
    this.root.add(g); this.arms[side] = g; g.position.set(0.3 * s, -0.9, -0.25);
    armReady.then((ok) => { if (!ok) return; const m = buildArm(side, { root: this.root, fore: g, hand, wristZ: WRIST, foreLen: FORE }); g.userData.m = m; for (const q of m.meshes) q.visible = g.visible; this._fingers(g, g.userData.grip, 0, 0); this._rig(side, g); });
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
  // the rest of the arm follows the forearm group: the upper arm from the shoulder to the elbow, the sleeve turned with the
  // elbow's hinge, the wrist's twist shared between the hand, the cuff and the forearm like a real radius and ulna
  _rig(side, arm) {
    const M = arm.userData.m; if (!M) return; const vis = arm.visible && this.root.visible; for (const q of M.meshes) q.visible = vis; if (!vis) { M.tw = null; return; }
    const s = arm.userData.s, B = M.bone; this._shoulder(s, _S); _E.set(0, 0, -ELB).applyQuaternion(arm.quaternion).add(arm.position); _W.set(0, 0, -WRIST).applyQuaternion(arm.quaternion).add(arm.position);
    _f.subVectors(_S, _E); const L = Math.max(0.05, _f.length()); _f.multiplyScalar(1 / L);
    // the hinge of the elbow: across the plane of the arm (it bends down and out)
    const P = this.G.player, pt = P.camera.rotation.x, c = Math.cos(pt), sn = Math.sin(pt); _n.set(0.6 * s, -1 * c + 0.2 * sn, 1 * sn + 0.2 * c);
    _u.subVectors(_W, _S).cross(_n); if (_u.lengthSq() < 1e-8) _u.set(s, 0, 0);
    _x.copy(_u).addScaledVector(_f, -_u.dot(_f)).normalize(); _y.crossVectors(_f, _x); B.upper.position.copy(_E); B.upper.quaternion.setFromRotationMatrix(_m.makeBasis(_x, _y, _f)); B.upper.scale.set(1, 1, L);
    _qa.copy(arm.quaternion).invert(); _u.applyQuaternion(_qa); const roll = wrap(Math.atan2(_u.y, _u.x) - M.hinge); B.fore.rotation.z = roll;
    const h = arm.userData.hand.quaternion; let tw = wrap(2 * Math.atan2(h.z, h.w));
    // a palm turned up comes up over the thumb, never the other way round; the twist goes on from where it was, so the sleeve never jumps
    const fresh = M.tw == null; if (!fresh) tw = M.tw + wrap(tw - M.tw); if (tw * s > (fresh ? 1.3 : 1.9)) tw -= s * Math.PI * 2; else if (tw * s < -4.4) tw += s * Math.PI * 2; M.tw = tw;
    B.twist.rotation.z = tw; const cu = roll + (tw - roll) * 0.6; M.cu = fresh ? cu : M.cu + (cu - M.cu) * 0.3; B.cuff.rotation.z = M.cu;
  }
  // finger curl from a grip amount (0 open .. 1 closed); the relaxed hand always keeps a little curl and breathes slightly
  _fingers(arm, grip, t, tr, thumb = grip) {
    const U = arm.userData, M = U.m, ph = U.fx, s = U.s; if (!M) return;
    for (let f = 1; f < 5; f++) {
      const D = M.digits[f], fi = f - 1, w = Math.sin(t * 0.8 + ph + fi * 0.9) * 0.025 + Math.sin(t * 41 + fi * 2.1 + ph) * 0.012 * tr * 3;
      const g = Math.max(0, Math.min(1, grip * CURL[fi][0])), a = [CURL[fi][1] + g * 1.12 - w, 0.12 + g * 1.5 - w * 1.4, 0.08 + g * 0.9 - w];
      // open: the model's own splay, drawn in a little; closing: the fingers come side by side and lean together toward the palm
      _q2.setFromAxisAngle(_up, s * CURL[fi][2]).multiply(D[0].base); _q.setFromAxisAngle(_zAxis, s * CURL[fi][3]); _q2.slerp(_q, sstep(Math.min(1, g * 1.5)));
      D[0].b.quaternion.copy(_q2).multiply(_q.setFromAxisAngle(_xAxis, -a[0])); for (let j = 1; j < 3; j++) D[j].b.quaternion.copy(D[j].base).multiply(_q.setFromAxisAngle(_xAxis, -a[j]));
    }
    // the thumb: from beside the palm to over the fingers
    const T = M.digits[0], g = Math.min(1, thumb * 1.05), k = sstep(g), th = this.THUMB; _e.set(lerp(th.open[0], th.closed[0], k), s * lerp(th.open[1], th.closed[1], k), s * lerp(th.open[2], th.closed[2], k));
    T[0].b.quaternion.setFromEuler(_e).multiply(T[0].bind); T[1].b.quaternion.copy(T[1].base).multiply(_q.setFromAxisAngle(_xAxis, -lerp(th.open[3], th.closed[3], k))); T[2].b.quaternion.copy(T[2].base).multiply(_q.setFromAxisAngle(_xAxis, -lerp(th.open[4], th.closed[4], k)));
  }
  // where the arm root must be so that this hand holds the grasped object at its own spot (camera space).
  // grasp: { obj (a child of the camera), turn (the part of it the player turns), at: { R, L } spots in `turn`'s space, aim, point: [y, z] of the
  // hand that lies on the spot, grip, thumb }; the hands move and turn with the object
  _graspPoint(side, arm) {
    const o = this.grasp; if (!o || this.target[side] !== 'examine' || (this.reach && this.reach.side === side)) return null;
    if (this._hv(side) || !o.at[side]) return false;           // this hand keeps what it holds / a small item: one hand
    if (this.mode === 'car' && side === 'L') return false;     // in the car: one hand (the right), the left stays on the wheel
    o.obj.updateMatrix(); o.turn.updateMatrix(); _ep.copy(o.at[side]).applyMatrix4(o.turn.matrix).applyMatrix4(o.obj.matrix);
    return this._place(side, arm, _ep, o.point[0], o.point[1]);
  }
  // hand over from a reach to holding: the arm goes on from exactly where it is
  takeOver() {
    const R = this.reach; if (!R) return; const arm = this.arms[R.side], c = this.cur[R.side]; if (R.w > 0.3) { c.p = [arm.position.x, arm.position.y, arm.position.z]; c.r = [arm.rotation.x, arm.rotation.y, arm.rotation.z]; arm.userData.grip = R.g ?? arm.userData.grip; } this.reach = null;
  }
  // arm root + forearm angles that put a point of the hand (hand-local 0, gy, gz) at camera-space point `ep`;
  // the forearm comes up from below and outside (where the elbow is), so the wrist bends only a little
  _place(side, arm, ep, gy = 0, gz = 0) {
    const s = side === 'R' ? 1 : -1, hand = arm.userData.hand;
    _gp.set(0, gy, gz).applyQuaternion(hand.quaternion).applyQuaternion(arm.quaternion); _W.subVectors(ep, _gp); // the wrist
    const o = this._armFor(s, _W, {}); return o;
  }
  // put the seated body on the cushion under the seat's eye point. The car is small and the eye sits low, so the body above the hips is
  // shortened to end below the view (seen only from above, looking down)
  _seat(st) {
    const f = (this.seated ||= seatedBody()); if (!f) return; if (!f.parent) this.body.add(f); const rig = f.userData.rig; rig.b.spine05.scale.y = 0.6; if (f.userData.at === st) return;
    f.userData.at = st; f.rotation.y = st.yaw + Math.PI; f.position.set(0, 0, 0); rig.update(0, true); f.updateMatrixWorld(true); rig.worldOf('root', null, _ep);
    f.position.copy(st.pos).sub(_ep); f.position.y -= 0.47; f.position.addScaledVector(_tg.set(Math.sin(st.yaw), 0, Math.cos(st.yaw)), 0.24); f.updateMatrixWorld(true);
  }
  // the held object that is drawn (the flashlight and the tape recorder are carried out of view)
  _hv(side) { const o = this.held[side]; return o && !o.userData.stow ? o : null; }
  get mode() { return this.G.player.seat && !this.forceWalk ? 'car' : 'walk'; }
  pose(side, name) { if (side === 'B') { this.target.L = name; this.target.R = name; } else this.target[side] = name; }
  both(name) { this.target.L = name; this.target.R = name; }
  hold(side, obj, pos = [0, 0, -0.06], rot = [0, 0, 0]) {
    this.release(side); this.held[side] = obj; const hand = this.arms[side].userData.hand;
    obj.position.set(pos[0], pos[1], pos[2] + PALM_Z); obj.rotation.set(...rot); hand.add(obj); obj.traverse((m) => { if (m.isMesh) { m.frustumCulled = false; m.renderOrder = 6; } });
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
    const hand = arm.userData.hand; _gp.set(...(R.point || TOUCH)).applyQuaternion(hand.quaternion).applyQuaternion(R.q || arm.quaternion); _W.subVectors(_tg, _gp);
    const o = this._armFor(s, _W, _pr); _e.set(o.r[0], o.r[1], 0); _qa.setFromEuler(_e); R.q = (R.q || new THREE.Quaternion()).copy(_qa);
    // on the way there and back the wrist moves in a straight line between the pose and the spot (blending the elbow instead would swing the hand)
    _tg.set(0, 0, -WRIST).applyQuaternion(arm.quaternion).add(arm.position); arm.quaternion.slerp(_qa, e); _W.lerpVectors(_tg, _W, e);
    arm.position.copy(_W).sub(_tg.set(0, 0, -WRIST).applyQuaternion(arm.quaternion));
    if (arm.scale.z !== 1) arm.scale.z = 1;
  }
  // a short touch with one hand (a switch, a key, a mirror, someone's hand): reach the world point, hold, come back.
  // Does nothing while an interaction already uses the hands. o.aim: the hand's orientation in camera space, o.point: the
  // point of the hand that touches, o.grip: how the fingers close on it.
  async touch(side, at, hold = 0.4, o = {}) {
    const G = this.G; if (this.reach && !this.reach.touch && this.reach.want) return;
    const fn = typeof at === 'function' ? at : () => at;
    const R = { fn, side, w: 0, go: true, want: 1, shake: 0, touch: true, aim: o.aim || null, point: o.point || null, grip: o.grip }; this.reach = R;
    try { const t0 = G.time; await G.until(() => R.w >= 0.97 || this.reach !== R || G.time - t0 > 1.6); await G.wait(hold); }
    catch (e) { /* the scene changed */ }
    finally { if (this.reach === R) R.want = 0; }
  }

  update(dt) {
    const G = this.G, P = G.player, t = G.time;
    const mode = this.mode, car = mode === 'car';
    // the body is drawn only in the car seat (outside, looking down shows no body)
    this.body.visible = car && this.root.visible && !!P.seat.car; if (this.body.visible) this._seat(P.seat);
    // in the car: looking toward the passenger seat takes the right hand off the wheel; it then follows the view
    let lookRight = false; if (car && P.seat) { const d = Math.atan2(Math.sin(P.yaw - P.seat.yaw), Math.cos(P.yaw - P.seat.yaw)); lookRight = d < -0.42; }
    const bobAmt = Math.min(1, P.speed / 2) * (P.running ? 1.6 : 1);
    this.bobT += P.speed * dt * (P.running ? 2.5 : 3.3);
    const tr = P.tremor; BEAM.value = G.flashlight ? Math.min(1, G.flashlight.spot.intensity / G.flashlight.base) * 0.34 : 0;
    for (const side of ['L', 'R']) {
      const s = side === 'R' ? 1 : -1, arm = this.arms[side], c = this.cur[side];
      const reaching = !!(this.reach && this.reach.side === side);
      let tName = this.target[side]; if (car && side === 'L' && tName === 'examine') tName = 'wheel'; // the left hand keeps the wheel while the right one holds the item
      const pk = this.peek[side], peeking = !!(pk && t < pk.until && !car && !reaching && !G.examining && this.held[side]); if (pk && t >= pk.until) this.peek[side] = null;
      let gs = peeking ? null : this._graspPoint(side, arm), pname = peeking ? pk.pose : gs === false ? (this._hv(side) ? (G.flashlight && G.flashlight.on ? 'flash' : 'carry') : (car && side === 'L' ? tName : 'low')) : tName;
      { const ho = this.held[side]; if (ho && ho.userData.stow) ho.visible = c.p[1] > -0.62 && (peeking || ho.visible); } // it stays in the hand until it is down out of view // a carried thing shows only while it is brought up
      if (car && side === 'R' && lookRight && !reaching && !gs && ['wheel', 'low', 'rest', 'carry', 'flash', 'tape'].includes(pname)) pname = 'ready';
      if (!car && HIDE.has(pname) && !this._hv(side) && !gs) pname = 'hidden';
      let tgt = this._poseVals(pname, s), PP = POSES[pname], an = null;
      const anf = this.anchor[side];
      if (anf && P.seat && !gs && !this._hv(side) && pname !== 'ready' && ['wheel', 'low', 'rest', 'carry', 'flash', 'tape'].includes(tName) && !reaching) { // things carried out of view do not keep a hand off the wheel
        P.camera.updateMatrixWorld(true); _ep.copy(anf()); P.camera.worldToLocal(_ep);
        if (_ep.z < -0.1 && _ep.y < 0.42 && _ep.length() < 0.75 && Math.abs(_ep.x) < 0.5) { an = this._place(side, arm, _ep, GRASP[0], GRASP[1]); pname = 'wheel'; }
        else { pname = 'low'; tgt = this._poseVals('low', s); PP = POSES.low; }
      }
      if (an) { tgt.p = an.p; tgt.r = an.r; }
      else if (gs) { tgt.p = gs.p; tgt.r = gs.r; }
      else if (PP && PP.hand && !(this.reach && this.reach.side === side)) { _ep.set(PP.hand[0] * s, PP.hand[1], PP.hand[2]); const pl = this._place(side, arm, _ep); tgt.p = pl.p; tgt.r = pl.r; } // poses given by where the hand is
      if (gs) { // holding: the hand stays on the object without lagging behind it; only the way to it is eased
        const st = (c.off ||= { p: c.p.map((v, i) => v - tgt.p[i]), r: c.r.map((v, i) => wrap(v - tgt.r[i])) }), k = Math.exp(-dt * 8);
        for (let i = 0; i < 3; i++) { c.p[i] = tgt.p[i] + (st.p[i] *= k); c.r[i] = tgt.r[i] + (st.r[i] *= k); }
      } else { c.off = null; const k = 1 - Math.exp(-dt * 9); for (let i = 0; i < 3; i++) { c.p[i] += (tgt.p[i] - c.p[i]) * k; c.r[i] += wrap(tgt.r[i] - c.r[i]) * k; } }
      const ph = side === 'R' ? 0 : Math.PI;
      const sway = Math.sin(t * 1.3 + ph) * 0.004;
      arm.position.set(
        c.p[0] + Math.cos(this.bobT * 0.5 + ph) * 0.012 * bobAmt + Math.sin(t * 36 + ph) * 0.004 * tr * 3,
        c.p[1] + Math.sin(this.bobT + ph) * 0.016 * bobAmt + sway + Math.sin(t * 43 + ph) * 0.004 * tr * 3,
        c.p[2]);
      arm.rotation.set(c.r[0] + Math.sin(t * 38 + ph) * 0.02 * tr * 3, c.r[1], c.r[2] + Math.sin(t * 33 + ph) * 0.02 * tr * 3);
      const gt = pname === 'hidden' && c.p[1] > -0.75 ? arm.userData.grip : gs ? this.grasp.grip : Math.max(GRIP[pname] ?? 0.22, this._hv(side) ? 0.5 : 0), th = gs ? this.grasp.thumb : gt; arm.userData.thumb += (th - arm.userData.thumb) * (1 - Math.exp(-dt * 10)); arm.userData.grip += (gt - arm.userData.grip) * (1 - Math.exp(-dt * 10));
      { const R0 = this.reach; let g = arm.userData.grip, tg = arm.userData.thumb;
        if (R0 && R0.side === side && R0.w > 0.2) { R0.g = R0.g ?? 0.1; const want = R0.want && R0.w > 0.93 ? (R0.grip ?? 0.55) : 0.08; R0.g += (want - R0.g) * (1 - Math.exp(-dt * (want > R0.g ? 9 : 14))); g = tg = R0.g; arm.userData.thumb = g; }
        this._fingers(arm, g, t, tr, tg); }
      const R = this.reach;
      // wrist: poses with `aim` keep the hand pointing that way in camera space whatever the forearm does
      { const P0 = POSES[pname] || POSES.rest, A = R && R.side === side ? R.aim : gs ? this.grasp.aim : P0.aim; if (A) { _e.set(A[0], A[1] * s, A[2] * s); _q.setFromEuler(_e); if (gs) _q.premultiply(this.grasp.turn.quaternion); _q2.copy(arm.quaternion).invert().multiply(_q); } else _q2.identity(); const away = pname === 'hidden' && !(R && R.side === side), hq = arm.userData.hand.quaternion; if (!away) hq.slerp(_q2, 1 - Math.exp(-dt * 10)); else if (c.p[1] < -0.8) hq.copy(_q2); } // going down the hand keeps its hold; below the view it relaxes
      if (R && R.side === side) this._ik(R, arm, s, dt);
      else if (arm.scale.z !== 1) arm.scale.z = 1;
      // outside the car an arm that has gone down out of view is not drawn at all
      arm.visible = car || pname !== 'hidden' || c.p[1] > -0.8 || !!(R && R.side === side && R.w > 0.001);
      this._rig(side, arm);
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
