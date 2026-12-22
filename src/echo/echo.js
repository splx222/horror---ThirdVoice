// The Echo: a tall almost-human figure that watches, imitates gestures, and (in its final form) chases.
import * as THREE from 'three';
import * as P from '../world/props.js';

export class Echo {
  constructor(G) {
    this.G = G; this.group = new THREE.Group(); this.group.visible = false; G.scene.add(this.group);
    this.fig = null; this.form = null; this.t = 0; this.snap = 0; this.tiltTarget = 0.5; this.lookAt = true; this.waveT = -1; this.pose = 'tilt';
    this.light = new THREE.PointLight(0xb8c4bc, 0, 8, 1.4); this.light.position.set(0, 2.5, 0.6); this.group.add(this.light);
    G.world.pin(this.light); // the light stays counted while the Echo is hidden (no shader recompiles when it appears)
    this.figs = {}; this.setForm('first'); G.addTicker((dt) => this.update(dt));
  }
  // build both forms (cached), so the chase never builds a figure mid-game; the world's prewarm compiles them
  prewarmForms() { const cur = this.form; for (const f of ['final', 'first']) { this.form = null; this.setForm(f); } if (cur !== 'first') this.setForm(cur); return Object.values(this.figs); }
  setForm(form) {
    if (this.form === form) return; this.form = form; if (this.fig) this.group.remove(this.fig);
    const first = form === 'first';
    if (this.figs[form]) { this.fig = this.figs[form]; this.group.add(this.fig); P.poseFigure(this.fig, first ? 'tilt' : 'reach'); this.pose = first ? 'tilt' : 'reach'; return; }
    this.fig = P.humanoid({ kind: first ? 'echo' : 'echo2', scale: first ? 1.16 : 1.1, armLen: first ? 1.3 : 1.55, cloth: first ? 0x3a3e3c : 0x242826, pants: first ? 0x242624 : 0x1a1c1a, skin: first ? 0x8a8a84 : 0x6c6c68 });
    this.figs[form] = this.fig; this.group.add(this.fig); P.poseFigure(this.fig, first ? 'tilt' : 'reach'); this.pose = first ? 'tilt' : 'reach';
  }
  place(x, y, z, yaw = 0) { this.group.position.set(x, y, z); this.group.rotation.y = yaw; }
  faceTo(point) { const p = this.group.position; this.group.rotation.y = Math.atan2(point.x - p.x, point.z - p.z); }
  show(v = true) { this.group.visible = v; }
  hide() { this.group.visible = false; this.waveT = -1; }
  setPose(name) { this.pose = name; P.poseFigure(this.fig, name); }
  wave(sec = 3.2) { this.waveT = 0; this.waveDur = sec; }
  get pos() { return this.group.position; }
  update(dt) {
    if (!this.group.visible || !this.fig) return; this.t += dt; const p = this.fig.userData.parts;
    if (this.waveT >= 0) {
      this.waveT += dt; const k = this.waveT, up = Math.min(1, k / 0.9), down = Math.max(0, Math.min(1, (this.waveDur - k) / 0.7)), a = Math.min(up, down);
      p.armR.sh.rotation.set(0, 0, -2.9 * a); p.armR.el.rotation.set(0, 0, 0.45 * a * Math.sin(k * 6.5));
      if (k >= this.waveDur) { this.waveT = -1; P.poseFigure(this.fig, this.pose); }
    }
    // head: tilted and slowly turning toward the player in small jerks
    if (this.lookAt && this.G.player) {
      const cam = this.G.player.camera.position, wp = this.group.position; const dx = cam.x - wp.x, dz = cam.z - wp.z;
      let want = Math.atan2(dx, dz) - this.group.rotation.y; want = Math.atan2(Math.sin(want), Math.cos(want)); want = Math.max(-1.0, Math.min(1.0, want));
      this.snap -= dt; if (this.snap <= 0) { this.snap = 0.4 + Math.random() * 1.6; this._want = want; }
      const cur = p.head.rotation.y, tgt = this._want ?? 0; p.head.rotation.y += (tgt - cur) * Math.min(1, dt * 7);
    }
    p.head.rotation.z = (this.form === 'first' ? this.tiltTarget : 0.25) + Math.sin(this.t * 0.9) * 0.05;
    p.torso.rotation.z = Math.sin(this.t * 0.6) * 0.03; p.hip.position.y = (0.95 * this.fig.userData.S) + Math.sin(this.t * 1.7) * 0.006;
  }
}
