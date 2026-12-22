// Hand-operated doors: tap E to swing fully, hold E to push/pull gradually. Optional lock / pass / barricade. Collider and occlusion follow the swing.
import * as THREE from 'three';
import { boxGeo, mat, flat } from '../engine/textures.js';

const wrapPi = (a) => Math.atan2(Math.sin(a), Math.cos(a));

export class Door {
  constructor(area, o) {
    this.G = area.world.G; this.area = area; this.o = o;
    const w = o.w ?? 0.95, h = o.h ?? 2.08; this.w = w; this.h = h;
    this.axis = o.axis ?? 'x'; this.hinge = o.hinge ?? 1; this.swing = o.swing ?? 1; this.maxOpen = o.maxOpen ?? 1.55;
    this.amount = 0; this.target = 0; this.speed = 2.3; this.locked = !!o.locked; this.barricaded = !!o.barricaded; this.needs = o.needs; this.name = o.name;
    this.snd = o.metal ? 'metal' : 'wood'; this.holdDir = 0; this.onOpen = o.onOpen; this.onClose = o.onClose; this.onLockedUse = o.onLockedUse; this.everOpened = false; this.fullyClosedLast = true; this.removed = false;
    const al = this.axis === 'x' ? [1, 0] : [0, 1], pe = this.axis === 'x' ? [0, 1] : [1, 0];
    const u0 = [-this.hinge * al[0], -this.hinge * al[1]], u1 = [this.swing * pe[0], this.swing * pe[1]];
    this.phi0 = Math.atan2(-u0[1], u0[0]); this.dphi = wrapPi(Math.atan2(-u1[1], u1[0]) - this.phi0);
    this.pivot = new THREE.Group(); this.pivot.position.set(o.x + this.hinge * al[0] * w / 2, 0, o.z + this.hinge * al[1] * w / 2);
    const m = o.metal ? ['metalDark', o.tint ?? 0xaaaaa0] : [o.mat ?? 'woodDark', o.tint ?? 0xffffff];
    const pw = w - 0.02, pm = mat(m[0], { color: m[1] });
    let panel = new THREE.Mesh(boxGeo(pw, h, 0.055, 1.6), pm); panel.position.set(pw / 2, h / 2, 0); panel.castShadow = true; panel.receiveShadow = true;
    if (o.window) { // a real hole for the window (a glass block inside a solid panel showed the wood through the glass)
      const hx0 = w / 2 - 0.15, hx1 = w / 2 + 0.15, hy0 = h * 0.72 - 0.2, hy1 = h * 0.72 + 0.2; panel = new THREE.Group();
      for (const [x0, x1, y0, y1] of [[0, pw, 0, hy0], [0, pw, hy1, h], [0, hx0, hy0, hy1], [hx1, pw, hy0, hy1]]) { const q = new THREE.Mesh(boxGeo(x1 - x0, y1 - y0, 0.055, 1.6), pm); q.position.set((x0 + x1) / 2, (y0 + y1) / 2, 0); q.castShadow = true; q.receiveShadow = true; panel.add(q); }
      const fr = flat(0x3a3a36); for (const [x, y, sx, sy] of [[w / 2, hy0 + 0.01, 0.3, 0.02], [w / 2, hy1 - 0.01, 0.3, 0.02], [hx0 + 0.01, h * 0.72, 0.02, 0.36], [hx1 - 0.01, h * 0.72, 0.02, 0.36]]) { const q = new THREE.Mesh(boxGeo(sx, sy, 0.03, 1), fr); q.position.set(x, y, 0); panel.add(q); } // the glazing bead
    }
    const hm = flat(0x9a9488);
    const h1 = new THREE.Mesh(boxGeo(0.12, 0.025, 0.1, 1), hm); h1.position.set(w - 0.14, h * 0.48, 0); const k = new THREE.Mesh(boxGeo(0.05, 0.05, 0.112, 1), hm); k.position.set(w - 0.1, h * 0.48, 0);
    this.pivot.add(panel, h1, k);
    if (o.window) { const gl = new THREE.Mesh(boxGeo(0.264, 0.364, 0.006, 1), mat('glassDirty', { transparent: true, opacity: 0.45 })); gl.position.set(w / 2, h * 0.72, 0); gl.userData.glass = true; gl.renderOrder = 3; this.pivot.add(gl); }
    this.pivot.rotation.y = this.phi0; area.group.add(this.pivot); this.panel = panel;
    // collider (closed footprint)
    const t = 0.14; this.col = this.axis === 'x' ? area.addCol(o.x - w / 2, 0, o.z - t / 2, o.x + w / 2, h, o.z + t / 2, { occ: 1, tag: 'door' }) : area.addCol(o.x - t / 2, 0, o.z - w / 2, o.x + t / 2, h, o.z + w / 2, { occ: 1, tag: 'door' });
    this.center = area.W(o.x, 1, o.z);
    // interaction
    const grp = new THREE.Group(); grp.position.set(o.x, h / 2, o.z); area.group.add(grp);
    this.it = area.interact({ obj: grp, radius: 0.8, label: () => this.label(), hitbox: this.axis === 'x' ? [w, h, 0.5] : [0.5, h, w], onUse: () => this.use(), onHold: (dt, held) => this.hold(dt, held), onRelease: () => this.release(), can: () => !this.removed });
    const _hv = new THREE.Vector3(); this.it.anchor = () => { _hv.set(w - 0.13, h * 0.47, 0.05); const pp = this.G.player.pos; const side = this.pivot.worldToLocal(new THREE.Vector3(pp.x, 0, pp.z)).z >= 0 ? 1 : -1; _hv.z = 0.045 * side; return this.pivot.localToWorld(_hv.clone()); };
    this.it.reachDist = 0.62; this.it.hold = 1.5; this.it.holdMin = 0.5;
    area.doors.push(this); area.onUpdate((dt) => this.update(dt));
    if (o.open) { this.amount = this.target = o.open; this._apply(); }
    this.sfxPos = () => this.center;
  }
  label() {
    if (this.barricaded) return 'Забаррикадировано'; if (this.locked) return this.needs ? 'Закрыто · нужен пропуск' : 'Заперто';
    return this.target > 0.5 || this.amount > 0.5 ? 'Закрыть' : 'Открыть';
  }
  use() {
    const G = this.G;
    if (this.barricaded || this.locked) {
      if (this.locked && this.needs && G.has(this.needs)) { this.locked = false; G.audio.play('keycard', { vol: 0.6, pos: this.sfxPos }); G.sub && G.sub('Пропуск сработал.', null, 2); return G.wait(0.5); }
      G.audio.play('doorLocked', { pos: this.sfxPos, vol: 0.7, rand: 0.1 }); G.act && G.act.rattle(0.5);
      if (this.onLockedUse) this.onLockedUse(this); G.player.shake = Math.max(G.player.shake, 0.08); return G.wait(0.5);
    }
    this.setOpen(this.amount < 0.5 && this.target < 0.5 ? 1 : 0);
    // resolves when the door has (nearly) reached its target, so the hand follows the handle all the way
    return new Promise((res) => { let t = 0; const off = G.addTicker((dt) => { t += dt; if (Math.abs(this.amount - this.target) < 0.04 || t > 1.4) { off(); res(); } }); });
  }
  hold(dt, held) {
    if (this.barricaded || this.locked || held < 0.3) return;
    if (!this.holdDir) this.holdDir = this.amount < 0.5 ? 1 : -1;
    this.target = Math.max(0, Math.min(1, this.amount + this.holdDir * 0.2)); this.speed = 1.2;
    this.G.hands.pose('R', 'push');
    if (this.holdDir > 0 && !this._creaking && this.amount < 0.2) this._startOpenSound(0.8);
  }
  release() { if (this.holdDir) { this.target = this.amount; this.holdDir = 0; this.speed = 2.3; this.G.hands.pose('R', this.G.flashlight?.has ? (this.G.flashlight.on ? 'flash' : 'carry') : 'rest'); } }
  setOpen(v, o = {}) {
    if (this.removed) return; const was = this.target; this.target = v; this.speed = o.slow ? 0.45 : o.fast ? 6 : 2.3;
    if (v > was && !o.silent && this.amount < 0.15) this._startOpenSound(o.slow ? 0.7 : 1);
    if (o.slam) { this.speed = 9; }
    this._silent = !!o.silent;
  }
  _startOpenSound(vol) {
    const G = this.G; G.audio.variant('doorCreak', 3, { pos: this.sfxPos, vol: 0.55 * vol, rate: this.snd === 'metal' ? 0.8 : 1 });
    G.audio.play('doorOpenLatch', { pos: this.sfxPos, vol: 0.5 }); this._creaking = true; setTimeout(() => (this._creaking = false), 900);
  }
  slam() { this.setOpen(0, { slam: true }); }
  remove() { this.removed = true; this.pivot.visible = false; this.col.enabled = false; this.target = 0; }
  restore() { this.removed = false; this.pivot.visible = true; }
  get isOpen() { return this.amount > 0.3; }
  _apply() { this.pivot.rotation.y = this.phi0 + this.dphi * this.amount * (this.maxOpen / (Math.PI / 2)) ; }
  update(dt) {
    const d = this.target - this.amount;
    if (Math.abs(d) > 0.0005) {
      const was = this.amount, step = Math.sign(d) * Math.min(Math.abs(d), (this.speed / (Math.PI / 2)) * dt * (Math.abs(d) < 0.12 && this.target === 0 ? 0.6 : 1));
      this.amount += step; this._apply();
      if (was < 0.02 && this.amount >= 0.02 && !this.everOpened) { this.everOpened = true; this.onOpen && this.onOpen(this); }
      if (was < 0.02 && this.amount >= 0.02) this.onOpen && this.everOpened && this.onOpenEvery && this.onOpenEvery(this);
      if (this.amount <= 0.001 && was > 0.001) { this.amount = 0; this._apply(); if (!this._silent) this.G.audio.play('doorClose', { pos: this.sfxPos, vol: Math.min(1, 0.35 + Math.abs(step) * 20), rand: 0.06 }); this.onClose && this.onClose(this); }
    }
    this.col.enabled = this.amount < 0.28 && !this.removed;
  }
}
