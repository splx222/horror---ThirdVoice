// The Echo: a tall almost-human figure that watches, imitates gestures, and (in its final form) chases.
import * as THREE from 'three';
import { makeFigure } from '../world/figures.js';

export class Echo {
  constructor(G) {
    this.G = G; this.group = new THREE.Group(); this.group.visible = false; G.scene.add(this.group);
    this.fig = null; this.form = null; this.t = 0; this.snap = 0; this.tiltTarget = 0; this.lookAt = true; this.waveT = -1; this.pose = 'tilt';
    this.light = new THREE.PointLight(0xb8c4bc, 0, 8, 1.4); this.light.position.set(0.5, 2.45, 1.15); this.group.add(this.light);
    G.world.pin(this.light); // the light stays counted while the Echo is hidden (no shader recompiles when it appears)
    this.figs = {}; for (const [form, id] of [['first', 'echo-first'], ['final', 'echo-final']]) { const f = makeFigure(id); f.visible = false; this.group.add(f); this.figs[form] = f; }
    this.figs.final.userData.rig.ripple = 1; this.figs.final.userData.rig.armSwing = 0.25; this.setForm('first'); G.addTicker((dt) => this.update(dt));
  }
  get rig() { return this.fig.userData.rig; }
  setForm(form) {
    if (this.form === form) return; this.form = form; for (const k in this.figs) this.figs[k].visible = k === form; this.fig = this.figs[form];
    this.setPose(form === 'first' ? 'tilt' : 'reach', 0); this.rig.walk(false); this.rig.gait = 0; this.rig.waving = 0;
  }
  place(x, y, z, yaw = 0) { this.group.position.set(x, y, z); this.group.rotation.y = yaw; }
  faceTo(point) { const p = this.group.position; this.group.rotation.y = Math.atan2(point.x - p.x, point.z - p.z); }
  show(v = true) { this.group.visible = v; }
  hide() { this.group.visible = false; if (this.waveT >= 0) { this.waveT = -1; this.setPose(this.pose, 0); this.rig.waving = 0; } this.rig.speakT = 0; }
  setPose(name, sec = 0.5) { this.pose = name; this.rig.pose(name, sec); }
  // raises its arm slowly, waves, lets it sink again
  wave(sec = 3.2) { this.waveT = 0; this.waveDur = sec; this.rig.pose('wave', 1.1); }
  // the catch: both hands come up on either side of the view, the face right in front, lit from below
  grab() {
    const g = this.group, V = (x, y, z) => new THREE.Vector3(x, y, z); this.rig.head.yaw = this.rig.head.tilt = 0; this.setPose('lunge', 0.12); this.light.position.set(0.1, 1.42, 1.2); this.light.intensity = 0.95;
    for (const [s, k] of [['L', 1], ['R', -1]]) this.rig.arm(s, () => g.localToWorld(V(0.2 * k, 1.6, 0.86)), { dir: [-0.25 * k, 0.55, 0.8], palm: [-0.8 * k, -0.1, 0.6], pole: [0.8 * k, -0.5, 0], curl: 0.35, sec: 0.14 });
  }
  // the end of it: it holds its own head and screams
  howl(sec = 0.5) { this.setPose('howl', sec); const r = this.rig; for (const [s, k] of [['L', 1], ['R', -1]]) r.arm(s, () => r.worldOf('head', new THREE.Vector3(0.1 * k, 0.08, 0.03)), { dir: [-0.35 * k, 0.95, -0.1], palm: [-0.95 * k, 0, -0.2], pole: [0.8 * k, -0.4, 0.2], curl: 0.3, sec: sec * 1.3 }); }
  letGo() { this.rig.armDown('L', 0); this.rig.armDown('R', 0); this.light.position.set(0.5, 2.45, 1.15); }
  get pos() { return this.group.position; }
  // a point of the head in the world (default: between the eyes)
  headPoint(y = 0.09, z = 0.1) { return this.rig.worldOf('head', new THREE.Vector3(0, y, z)); }
  update(dt) {
    if (!this.group.visible || !this.fig) return; this.t += dt; const r = this.rig;
    if (this.waveT >= 0) {
      this.waveT += dt; const k = this.waveT; r.waving += ((k > 0.8 && k < this.waveDur - 0.8 ? 1 : 0) - r.waving) * (1 - Math.exp(-dt * 7));
      if (k >= this.waveDur - 0.7 && r.poseName === 'wave') r.pose(this.pose, 1.0);
      if (k >= this.waveDur + 0.4) { this.waveT = -1; r.waving = 0; }
    }
    // the head: tilted, and turning toward the player in small jerks
    let tgt = 0;
    if (this.lookAt && this.G.player) {
      const cam = this.G.player.camera.position, wp = this.group.position, dx = cam.x - wp.x, dz = cam.z - wp.z;
      let want = Math.atan2(dx, dz) - this.group.rotation.y; want = Math.atan2(Math.sin(want), Math.cos(want)); want = Math.max(-1.1, Math.min(1.1, want));
      this.snap -= dt; if (this.snap <= 0) { this.snap = 0.4 + Math.random() * 1.6; this._want = want; this._tilt = (Math.random() - 0.35) * 0.22; }
      tgt = this._want ?? 0;
    } else this._tilt = 0;
    r.head.yaw += (tgt - r.head.yaw) * Math.min(1, dt * 7);
    r.head.tilt += (this.tiltTarget + (this._tilt || 0) + Math.sin(this.t * 0.9) * 0.05 - r.head.tilt) * Math.min(1, dt * 9);
  }
}
