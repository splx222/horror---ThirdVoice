// Cheap atmosphere effects: rain streaks around the camera, dust motes in the flashlight beam, light shafts.
import * as THREE from 'three';

export class Rain {
  constructor(scene) {
    const N = 900; this.N = N; this.pos = new Float32Array(N * 3); this.geo = new THREE.BufferGeometry();
    this.verts = new Float32Array(N * 6);
    for (let i = 0; i < N; i++) { this.pos[i * 3] = (Math.random() - 0.5) * 18; this.pos[i * 3 + 1] = Math.random() * 12; this.pos[i * 3 + 2] = (Math.random() - 0.5) * 18; }
    this.geo.setAttribute('position', new THREE.BufferAttribute(this.verts, 3));
    this.mat = new THREE.LineBasicMaterial({ color: 0x9fb0bc, transparent: true, opacity: 0.0, fog: true, depthWrite: false });
    this.mesh = new THREE.LineSegments(this.geo, this.mat); this.mesh.frustumCulled = false; this.mesh.renderOrder = 3; scene.add(this.mesh);
    this.k = 0;
  }
  update(dt, cam, target) {
    this.k += (target - this.k) * (1 - Math.exp(-dt * 1.5)); this.mesh.visible = this.k > 0.02; if (!this.mesh.visible) return;
    this.mat.opacity = 0.32 * Math.min(1, this.k);
    const p = this.pos, v = this.verts, cx = cam.position.x, cy = cam.position.y, cz = cam.position.z, sp = 15 * dt;
    const count = Math.floor(this.N * Math.min(1, this.k));
    for (let i = 0; i < this.N; i++) {
      let x = p[i * 3], y = p[i * 3 + 1] - sp, z = p[i * 3 + 2];
      if (y < -3) { y += 12; x = (Math.random() - 0.5) * 18; z = (Math.random() - 0.5) * 18; }
      p[i * 3] = x; p[i * 3 + 1] = y; p[i * 3 + 2] = z;
      const on = i < count ? 1 : 0, L = 0.55 * on;
      const wx = cx + x, wy = cy + y, wz = cz + z;
      v[i * 6] = wx; v[i * 6 + 1] = wy; v[i * 6 + 2] = wz; v[i * 6 + 3] = wx - 0.06 * on; v[i * 6 + 4] = wy + L; v[i * 6 + 5] = wz;
    }
    this.geo.attributes.position.needsUpdate = true;
  }
}

export class Dust {
  constructor(scene) {
    const N = 90; this.N = N; this.pos = new Float32Array(N * 3); this.vel = new Float32Array(N * 3);
    this.geo = new THREE.BufferGeometry(); this.geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(N * 3), 3));
    // small soft round motes (a square 0.035 m point was a 10+ px white block close to the camera)
    const c = document.createElement('canvas'); c.width = c.height = 16; const x = c.getContext('2d'); const gr = x.createRadialGradient(8, 8, 0, 8, 8, 8); gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.45, 'rgba(255,255,255,0.55)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = gr; x.fillRect(0, 0, 16, 16);
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
    this.mat = new THREE.PointsMaterial({ color: 0xd8d4c0, size: 0.011, map: t, transparent: true, opacity: 0.0, sizeAttenuation: true, depthWrite: false, fog: false });
    this.mesh = new THREE.Points(this.geo, this.mat); this.mesh.frustumCulled = false; scene.add(this.mesh);
    for (let i = 0; i < N; i++) this._reset(i, true);
    this.k = 0;
  }
  _reset(i) { // local cone in front of the camera (x right, y up, z forward distance)
    const d = 0.9 + Math.random() * 4.9, a = Math.random() * 6.283, r = Math.random() * d * 0.4;
    this.pos[i * 3] = Math.cos(a) * r; this.pos[i * 3 + 1] = Math.sin(a) * r * 0.8 - 0.1; this.pos[i * 3 + 2] = d;
    this.vel[i * 3] = (Math.random() - 0.5) * 0.04; this.vel[i * 3 + 1] = (Math.random() - 0.5) * 0.03 - 0.005; this.vel[i * 3 + 2] = (Math.random() - 0.5) * 0.04;
  }
  update(dt, cam, on) {
    this.k += ((on ? 1 : 0) - this.k) * (1 - Math.exp(-dt * 5)); this.mesh.visible = this.k > 0.03; if (!this.mesh.visible) return;
    this.mat.opacity = 0.5 * this.k; const arr = this.geo.attributes.position.array;
    const m = cam.matrixWorld, e = m.elements;
    for (let i = 0; i < this.N; i++) {
      for (let j = 0; j < 3; j++) this.pos[i * 3 + j] += this.vel[i * 3 + j] * dt;
      if (this.pos[i * 3 + 2] < 0.8 ||this.pos[i * 3 + 2] > 6.4) this._reset(i);
      const x = this.pos[i * 3], y = this.pos[i * 3 + 1], z = -this.pos[i * 3 + 2];
      arr[i * 3] = e[0] * x + e[4] * y + e[8] * z + e[12]; arr[i * 3 + 1] = e[1] * x + e[5] * y + e[9] * z + e[13]; arr[i * 3 + 2] = e[2] * x + e[6] * y + e[10] * z + e[14];
    }
    this.geo.attributes.position.needsUpdate = true;
  }
}
