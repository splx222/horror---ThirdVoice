// Seamless "mini-cutscene" interactions: when the player uses something, the camera turns to it, Daniel steps closer (or leans, when seated),
// his hand reaches the exact spot (procedural arm IK in Hands), the action plays, and the hand returns — no fades, no UI. Wrapped around every
// interactable's onUse in Area.interact().
import { TOUCH } from '../engine/hands.js';
import * as THREE from 'three';
import { CANCEL } from '../game.js';

const V = THREE.Vector3;
const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));
const _a = new V(), _t = new V(), _b = new V(), _c = new V();
const LEAN_D = 0.6; // eye-to-hand distance the body leans in to during an interaction
const REACH = 0.64; // shoulder to fingertip with the elbow still a little bent (engine/hands.js: upper arm 0.29, forearm 0.31, hand 0.12)

export class Actions {
  constructor(G) { this.G = G; this.busy = false; G.act = this; }

  anchorOf(it) {
    if (it.anchor) return it.anchor;
    const o = (it.hit && it.hit[0]) || it.obj; return () => o.getWorldPosition(new V());
  }
  tip(side = 'R') { const h = this.G.hands.arms[side].userData.hand; return h.localToWorld(new V(...TOUCH)); }

  // run `fn` (the interactable's original onUse) inside the reach animation
  async run(it, fn) {
    const G = this.G; if (this.busy || G.examining || G.hands.reachLock) return;
    if (it.reach === false || (it.skipReach && it.skipReach())) return fn(it);
    this.busy = true; G.actBusy = true; const tk = G.token;
    try {
      const lab = String((typeof it.label === 'function' ? it.label() : it.label) || '');
      // how the hand closes when it gets there: a fist round a handle or lever, a pinch for small things, a flat hand for buttons and switches
      const grip = it.grip ?? (/Нажать|кнопк|Выключател|свет|звонок|Позвонить/i.test(lab) ? 0.12 : /Взять|Поднять|кассет/i.test(lab) ? 0.42 : /Рубильник|Рычаг|питани/i.test(lab) ? 0.8 : 0.62);
      await this.start(this.anchorOf(it), { dist: it.reachDist, side: it.reachSide, stand: it.standAt, grip });
      let p; try { p = fn(it); } catch (e) { console.error(e); }
      const minHold = it.holdMin ?? 0.4, maxHold = it.hold ?? 1.0;
      await Promise.all([G.wait(minHold), Promise.race([Promise.resolve(p).catch((e) => { if (e !== CANCEL) console.error(e); }), G.wait(maxHold)])]);
    } catch (e) { if (e !== CANCEL) console.error(e); }
    finally { await this.finish(tk); }
  }

  async start(anchor, o = {}) {
    const G = this.G, P = G.player, H = G.hands; P.actLock = true; P.auto = null;
    const a0 = anchor(); const seated = !!P.seat;
    // which hand: the free one (the flashlight lives in the right hand)
    const busyR = !!H._hv('R'), busyL = !!H._hv('L'); // only a drawn held object occupies a hand (the flashlight is carried out of view)
    const cam = P.camera; cam.updateMatrixWorld(true); const loc = cam.worldToLocal(a0.clone());
    let side = o.side || (busyR || loc.x < -0.2 ? 'L' : 'R'); if (busyL && side === 'L' && !busyR) side = 'R';
    if (seated && !o.side) side = loc.x < -0.15 ? 'L' : 'R'; // in the car: things on the passenger seat are taken with the right hand
    H.reach = { fn: anchor, side, w: 0, go: false, want: 1, shake: 0, grip: o.grip }; H.reachLock = false;
    let stop = Math.min(o.dist ?? 0.6, 0.62); // close enough for a real arm (shoulder to fingertip about 0.7 m)
    // it.standAt: a spot to step to (in front of a locker, so what is inside is in view once it opens), used when it is free floor
    let st = o.stand ? o.stand() : null; if (st && !seated) { const c = st.clone(); G.world.resolve(c, 0.3, 1.6); if (c.distanceTo(st) > 0.02 || st.distanceTo(P.pos) > 2.2 || G.world.rayBlocked(_b.set(P.pos.x, P.pos.y + 1, P.pos.z), _c.set(st.x, P.pos.y + 1, st.z))) st = null; } else st = null;
    P.actCrouch = !seated && a0.y < P.pos.y + 0.5;
    if (!seated) { if (this.leanOff) this.leanOff(); this.leanOff = G.addTicker(() => this.leanTo(anchor())); }
    await new Promise((res) => {
      let t = 0, still = 0, short = 0, touch = 0; const tk = G.token;
      const off = G.addTicker((dt) => {
        if (tk !== G.token) { off(); res(); return; }
        t += dt; const a = anchor(); _a.set(a.x - P.pos.x, 0, a.z - P.pos.z); const hd = _a.length();
        let rem = 0;
        if (!seated) {
          if (st) { _a.set(st.x - P.pos.x, 0, st.z - P.pos.z); rem = Math.max(0, _a.length() - 0.04); } else rem = Math.max(0, hd - stop); if (_a.lengthSq() > 1e-6) _a.normalize();
          const sp = Math.min(1.5, rem * 3.2 + (rem > 0.05 ? 0.25 : 0)); P.auto = { vx: _a.x * sp, vz: _a.z * sp };
        } else {
          _a.set(a.x - P.seat.pos.x, 0, a.z - P.seat.pos.z); const l = Math.min(0.3, _a.length() * 0.4); if (_a.lengthSq() > 1e-6) _a.normalize(); P.leanT.set(_a.x * l, Math.min(0, (a.y - P.seat.pos.y) * 0.1), _a.z * l);
        }
        // look at the target (critically damped, so the camera glides)
        const e = P.camera.position, dx = a.x - e.x, dy = a.y - e.y, dz = a.z - e.z;
        const ty = Math.atan2(-dx, -dz), tp = Math.max(-1.1, Math.min(1.1, Math.atan2(dy, Math.hypot(dx, dz)))); const k = 1 - Math.exp(-dt * 6);
        let ny = P.yaw + wrap(ty - P.yaw) * k; if (seated) ny = Math.max(P.seat.yaw - P.seat.yawRange, Math.min(P.seat.yaw + P.seat.yawRange, ny));
        P.yaw = ny; P.pitch += (tp * 0.9 - P.pitch) * k;
        const arrived = rem < 0.06; if (arrived) still += dt; else still = 0;
        if (rem < 0.45) H.reach.go = true;
        // the fingers must be on it before the door, drawer or lever moves: still short (a body blocked by a bed, a door frame), so a
        // half step closer; gives up after 0.9 s (something that really is out of reach) or 3.2 s in all
        let onIt = true;
        if (!seated && H.reach.w >= 0.98) { const gap = this.tip(H.reach.side).distanceTo(a); if (gap > 0.07) { onIt = false; short += dt; stop = Math.max(0.3, stop - dt * 0.7); touch = 0; } else touch += dt; } // touch: the hand lies on it, even if a desk keeps the body from coming closer
        if (touch > 0.1 || (arrived && H.reach.w >= 0.98 && (onIt || short > 0.9)) || (!seated && short > 0.9 && H.reach.w >= 0.98) || t > 3.2) { off(); res(); }
      });
    });
    P.auto = { vx: 0, vz: 0 };
  }

  // standing: the body leans in and bends so the eyes come within LEAN_D of what the hand holds (never more than 0.42 m, never up),
  // and eases back as it moves closer (a drawer pulled out, a door swung open)
  leanTo(a) {
    const P = this.G.player, e = P.camera.position; _t.set(a.x - (e.x - P.lean.x), a.y - (e.y - P.lean.y), a.z - (e.z - P.lean.z));
    const d = _t.length(), k = d > LEAN_D ? 1 - LEAN_D / d : 0; _t.multiplyScalar(k); if (_t.y > 0) _t.y = 0;
    // and far enough that the shoulder of the reaching arm gets within REACH of the spot (a handle at the end of a door
    // the body cannot step past, a drawer behind a bed): the shoulder sits 0.19 m to the side, 0.25 m under the eyes
    const H = this.G.hands, s = H.reach && H.reach.side === 'L' ? -1 : 1, cy = Math.cos(P.yaw), sy = Math.sin(P.yaw), sx = 0.19 * s, sz = 0.05;
    _b.set(a.x - (e.x - P.lean.x + sx * cy + sz * sy), a.y - (e.y - P.lean.y - 0.25), a.z - (e.z - P.lean.z - sx * sy + sz * cy));
    const sd = _b.length(); if (sd > REACH) { _b.multiplyScalar(1 - REACH / sd); if (_b.y > 0) _b.y = 0;
      if (Math.hypot(_b.x, _b.z) > Math.hypot(_t.x, _t.z)) { _t.x = _b.x; _t.z = _b.z; } _t.y = Math.min(_t.y, _b.y); }
    _t.y = Math.max(-0.4, _t.y); const l = Math.hypot(_t.x, _t.z); if (l > 0.45) { _t.x *= 0.45 / l; _t.z *= 0.45 / l; } P.leanT.copy(_t);
  }

  async finish(tk) {
    const G = this.G, P = G.player, H = G.hands; if (H.reach) H.reach.want = 0;
    if (this.leanOff) { this.leanOff(); this.leanOff = null; }
    P.auto = null; P.leanT.set(0, 0, 0);
    try { await G.wait(0.38); } catch (e) { /* scene changed: fall through to cleanup */ }
    if (H.reach && H.reach.want === 0) H.reach = null;
    P.actLock = false; P.actCrouch = false; G.actBusy = false; this.busy = false;
  }
  // the hand rattles a locked handle
  rattle(sec = 0.45) { const R = this.G.hands.reach; if (R) R.shake = sec; }
}
