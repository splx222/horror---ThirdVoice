// First-person controller: mouse look, WASD, run/crouch, collision, footsteps by surface, head bob, camera shake/tremor, seat mode.
import * as THREE from 'three';

const _f = new THREE.Vector3(), _r = new THREE.Vector3(), _t = new THREE.Vector3();

export class Player {
  constructor(G) {
    this.G = G;
    this.camera = new THREE.PerspectiveCamera(72, 16 / 9, 0.04, 110);
    this.camera.rotation.order = 'YXZ';
    this.pos = new THREE.Vector3(0, 0, 0); // feet
    this.yaw = 0; this.pitch = 0; this.roll = 0;
    this.eyeStand = 1.66; this.eyeCrouch = 1.05; this.eye = this.eyeStand;
    this.radius = 0.3; this.vel = new THREE.Vector3();
    this.crouching = false; this.running = false; this.moving = false; this.speed = 0;
    this.moveLocked = false; this.lookLocked = false;
    this.stepAcc = 0; this.bob = 0; this.shake = 0; this.tremor = 0; this.fov = 72; this.fovBase = 72;
    this.seat = null; this.lookTween = null; this.idle = 0; this.noise = 0; this.lastMoveT = 0;
    this.surface = 'concrete'; this.footLock = false; this.hidden = null; this.headTilt = 0;
    this.actLock = false; this.auto = null; this.actCrouch = false; this.lean = new THREE.Vector3(); this.leanT = new THREE.Vector3();
    this.stats = { runTime: 0, noiseEvents: 0, idleTotal: 0, distance: 0 };
    this.listeners = [];
  }

  get eyePos() { return _t.set(this.pos.x, this.pos.y + this.eye, this.pos.z); }
  get forward() { return _f.set(-Math.sin(this.yaw) * Math.cos(this.pitch), Math.sin(this.pitch), -Math.cos(this.yaw) * Math.cos(this.pitch)).clone(); }
  get flatForward() { return new THREE.Vector3(-Math.sin(this.yaw), 0, -Math.cos(this.yaw)); }

  teleport(x, y, z, yaw) { this.pos.set(x, y, z); if (yaw !== undefined) this.yaw = yaw; this.pitch = 0; this.vel.set(0, 0, 0); this.stepAcc = 0; }
  setSeat(s) { this.seat = s; if (s) { this.yaw = s.yaw; this.pitch = 0; } else if (this.G.hands) this.G.hands.setAnchor('B', null); }

  // is the point inside the view cone (dot threshold) and optionally unobstructed?
  sees(point, { cos = 0.75, maxDist = 60, los = true } = {}) {
    const e = this.camera.position; _r.copy(point).sub(e); const d = _r.length(); if (d > maxDist) return false;
    _r.normalize(); const fwd = this.forward; if (fwd.dot(_r) < cos) return false;
    if (los && this.G.world && this.G.world.rayBlocked(e, point)) return false;
    return true;
  }
  // smooth scripted look toward a point (returns promise)
  lookAtPoint(point, sec = 0.8) {
    return new Promise((res) => {
      const e = this.camera.position; const d = _r.copy(point).sub(e);
      const ty = Math.atan2(-d.x, -d.z), tp = Math.atan2(d.y, Math.hypot(d.x, d.z));
      let dy = ty - this.yaw; dy = Math.atan2(Math.sin(dy), Math.cos(dy));
      this.lookTween = { y0: this.yaw, dy, p0: this.pitch, dp: tp - this.pitch, t: 0, d: Math.max(0.05, sec), res };
    });
  }

  update(dt) {
    const G = this.G, inp = G.input;
    // ---- look ----
    const [mx, my] = inp.take(); G.mouseDelta = [mx, my];
    if (this.lookTween) {
      const lt = this.lookTween; lt.t += dt; const k = Math.min(1, lt.t / lt.d), e = k * k * (3 - 2 * k);
      this.yaw = lt.y0 + lt.dy * e; this.pitch = lt.p0 + lt.dp * e; if (k >= 1) { this.lookTween = null; lt.res(); }
    } else if (!this.lookLocked && !this.actLock && inp.locked) {
      this.yaw -= mx * inp.sens; this.pitch -= my * inp.sens;
      this.pitch = Math.max(-1.45, Math.min(1.45, this.pitch));
    }
    if (this.seat) { const s = this.seat; this.yaw = Math.max(s.yaw - s.yawRange, Math.min(s.yaw + s.yawRange, this.yaw)); this.pitch = Math.max(-s.pitchRange, Math.min(s.pitchRange * 0.8, this.pitch)); }
    if (this.hidden) { const s = this.hidden; let d = this.yaw - s.yaw; d = Math.atan2(Math.sin(d), Math.cos(d)); this.yaw = s.yaw + Math.max(-0.45, Math.min(0.45, d)); this.pitch = Math.max(-0.35, Math.min(0.35, this.pitch)); }

    // ---- move ----
    let wx = 0, wz = 0;
    const canMove = !this.moveLocked && !this.actLock && !this.seat && !this.hidden && inp.locked && !G.ui.blocking;
    if (canMove) {
      if (inp.down('KeyW')) wz -= 1; if (inp.down('KeyS')) wz += 1; if (inp.down('KeyA')) wx -= 1; if (inp.down('KeyD')) wx += 1;
      // C toggles crouching (a tap used to do nothing visible because it only crouched while held); Shift stands up.
      // Ctrl crouches while held, only when the keyboard is locked (fullscreen): otherwise Ctrl+W closes the tab.
      if (inp.pressed('KeyC')) this.crouchToggle = !this.crouchToggle;
      if (inp.pressed('ShiftLeft') || inp.pressed('ShiftRight')) this.crouchToggle = false;
      this.crouching = !!this.crouchToggle || (inp.kbLocked && (inp.down('ControlLeft') || inp.down('ControlRight')));
    } else if (this.hidden) this.crouching = true;
    else if (this.actLock) this.crouching = this.actCrouch;
    const wish = Math.hypot(wx, wz);
    this.running = canMove && wish > 0 && (inp.down('ShiftLeft') || inp.down('ShiftRight')) && !this.crouching && wz <= 0.01;
    const target = this.crouching ? 1.05 : this.running ? 3.9 : 1.95;
    const sinY = Math.sin(this.yaw), cosY = Math.cos(this.yaw);
    let tvx = 0, tvz = 0;
    if (wish > 0) { const nx = wx / wish, nz = wz / wish; tvx = (nx * cosY + nz * sinY) * target; tvz = (-nx * sinY + nz * cosY) * target; }
    if (this.actLock && this.auto) { tvx = this.auto.vx; tvz = this.auto.vz; }
    const acc = 1 - Math.exp(-dt * (wish > 0 || (this.auto && (tvx || tvz)) ? 11 : 14));
    this.vel.x += (tvx - this.vel.x) * acc; this.vel.z += (tvz - this.vel.z) * acc;
    const sp = Math.hypot(this.vel.x, this.vel.z); this.speed = sp; this.moving = sp > 0.25;
    if (sp > 0.01) {
      const steps = Math.ceil(sp * dt / 0.12), sdt = dt / steps;
      for (let i = 0; i < steps; i++) { this.pos.x += this.vel.x * sdt; this.pos.z += this.vel.z * sdt; G.world.resolve(this.pos, this.radius, 1.6); }
    }
    // ground following (stairs/ramps)
    const gy = G.world.groundAt(this.pos.x, this.pos.z, this.pos.y);
    if (gy !== null) { const dy = gy - this.pos.y; this.pos.y += Math.sign(dy) * Math.min(Math.abs(dy), dt * 7); }
    this.surface = G.world.surfaceAt(this.pos.x, this.pos.z);

    // ---- stats / noise ----
    this.noise = this.moving ? (this.running ? 1 : this.crouching ? 0.1 : 0.35) : 0;
    if (this.running && this.moving) this.stats.runTime += dt;
    if (!this.moving && !this.seat) { this.idle += dt; this.stats.idleTotal += dt; } else this.idle = 0;
    if (this.moving) this.stats.distance += sp * dt;

    // ---- footsteps ----
    if (this.moving && !this.footLock) {
      const stride = this.running ? 1.7 : this.crouching ? 0.95 : 1.28;
      this.stepAcc += sp * dt;
      if (this.stepAcc > stride) {
        this.stepAcc = 0; const v = this.running ? 0.95 : this.crouching ? 0.2 : 0.55;
        G.audio.step(this.surface, { vol: v, reverb: 0.2 });
        G.onFootstep && G.onFootstep(this.surface, this.running);
      }
    }
    // ---- head bob / shake ----
    const bobAmp = this.running ? 0.06 : this.crouching ? 0.018 : 0.034;
    if (this.moving) this.bob += sp * dt * (this.running ? 2.5 : 3.3); else this.bob *= 0.9;
    const eyeT = this.crouching ? this.eyeCrouch : this.eyeStand;
    this.eye += (eyeT - this.eye) * (1 - Math.exp(-dt * 9));
    this.shake = Math.max(0, this.shake - dt * 0.9);
    const tm = G.time;
    const trem = this.tremor, sh = this.shake;
    const ox = Math.cos(this.bob * 0.5) * bobAmp * 0.6 + (Math.sin(tm * 31) * 0.003 + Math.sin(tm * 47) * 0.002) * trem * 3 + (Math.random() - 0.5) * 0.02 * sh;
    const oy = Math.sin(this.bob) * bobAmp + (Math.sin(tm * 37) * 0.002) * trem * 3 + (Math.random() - 0.5) * 0.03 * sh;
    let ex = this.pos.x, ey = this.pos.y + this.eye, ez = this.pos.z;
    this.lean.lerp(this.leanT, 1 - Math.exp(-dt * 5));
    if (this.seat) { ex = this.seat.pos.x + this.lean.x; ey = this.seat.pos.y + this.lean.y; ez = this.seat.pos.z + this.lean.z; }
    else { ex += this.lean.x; ey += this.lean.y; ez += this.lean.z; } // standing: the body leans toward what the hand reaches for
    const cam = this.camera;
    cam.position.set(ex + cosY * ox, ey + oy, ez - sinY * ox);
    cam.rotation.set(this.pitch + Math.sin(tm * 41) * 0.0015 * trem * 3 + (Math.random() - 0.5) * 0.012 * sh, this.yaw, this.roll + this.headTilt + (-wx * 0.012) + Math.sin(tm * 29) * 0.002 * trem * 3 + (Math.random() - 0.5) * 0.01 * sh);
    // focus: the view slowly closes in on something that matters (a face, the figure at the end of the corridor); null lets go
    const fovT = this.focus ? this.focus : this.fovBase + (this.running && this.moving ? 4 : 0);
    this._fovRate = (this._fovRate ?? 6) + ((this.focus ? 0.8 : this.fov < this.fovBase - 1.5 ? 2.2 : 6) - (this._fovRate ?? 6)) * (1 - Math.exp(-dt * 4));
    this.fov += (fovT - this.fov) * (1 - Math.exp(-dt * this._fovRate)); if (Math.abs(cam.fov - this.fov) > 0.01) { cam.fov = this.fov; cam.updateProjectionMatrix(); }
    // tremor decays toward G.fear
    this.tremor += ((G.fear ?? 0) - this.tremor) * (1 - Math.exp(-dt * 1.5));
  }
}
