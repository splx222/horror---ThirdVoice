// Rain on car glass, drawn in the game's own pixel style: small beads of a few texels (a dark meniscus on the upper
// left, a refracted light lower half, a glint on the bigger ones), at about the screen's pixel density with nearest
// filtering. Beads gather, merge, run down leaving a faint wet trail, and the wipers clear exactly the sector their
// blades sweep (each blade is a radius r0..r1 around its pivot); water pushed by a blade is left as a line of beads
// where it turns round.
import * as THREE from 'three';

const SPR = {};
function sprite(r) { // r: 0 (one texel) .. 4
  if (SPR[r]) return SPR[r];
  const n = 2 * r + 1, c = document.createElement('canvas'); c.width = n; c.height = n; const x = c.getContext('2d', { willReadFrequently: true });
  const px = (i, j, col) => { x.fillStyle = col; x.fillRect(i, j, 1, 1); };
  if (r === 0) { px(0, 0, 'rgba(196,212,222,0.62)'); return (SPR[r] = c); }
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
    const dx = i - r, dy = j - r, d = Math.hypot(dx, dy); if (d > r + 0.35) continue;
    const edge = d > r - 0.7;
    if (edge) px(i, j, dy < 0 || (dx < 0 && dy <= 0) ? 'rgba(12,18,26,0.6)' : dy > 0 ? 'rgba(178,198,210,0.55)' : 'rgba(60,76,88,0.42)');
    else px(i, j, dy > 0 ? 'rgba(186,206,218,0.46)' : 'rgba(104,124,140,0.3)');
  }
  if (r >= 1) { const h = Math.max(0, r - Math.ceil(r * 0.6)); px(h, h, 'rgba(255,255,255,0.9)'); if (r >= 3) px(h + 1, h, 'rgba(255,255,255,0.5)'); }
  return (SPR[r] = c);
}

export class GlassRain {
  // o: { w, h (canvas texels), pw, ph (pane metres: the canvas covers it), count, rate (drops / s), fps }
  constructor(o) {
    this.w = o.w; this.h = o.h; this.pw = o.pw; this.ph = o.ph; this.s = this.w / this.pw; // texels per metre (same both ways)
    this.max = o.count ?? 90; this.rate = o.rate ?? 14; this.interval = 1 / (o.fps ?? 24);
    this.cv = document.createElement('canvas'); this.cv.width = this.w; this.cv.height = this.h; this.cx = this.cv.getContext('2d', { willReadFrequently: true }); this.cx.imageSmoothingEnabled = false;
    this.tr = document.createElement('canvas'); this.tr.width = this.w; this.tr.height = this.h; this.tx = this.tr.getContext('2d', { willReadFrequently: true }); // wet trails
    this.tex = new THREE.CanvasTexture(this.cv); this.tex.magFilter = THREE.NearestFilter; this.tex.minFilter = THREE.NearestFilter; this.tex.generateMipmaps = false; this.tex.colorSpace = THREE.SRGBColorSpace;
    this.mat = new THREE.MeshBasicMaterial({ map: this.tex, transparent: true, depthWrite: false, fog: false, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
    // CPU-backed canvases; each pane redraws on its own frames (random phase), never all at once
    GlassRain.n = (GlassRain.n || 0) + 1; this.acc2 = -((GlassRain.n * 0.37) % 1) * this.interval;
    this.drops = []; this.acc = 0; this.t = 0; this.blades = null; this.dirty = true;
    for (let i = 0; i < this.max * 0.75; i++) this._spawn(true);
  }
  // a plane of the pane's size, uv 0..1 over it (or a given geometry whose uv already covers the pane's rectangle)
  mesh(geo) { const m = new THREE.Mesh(geo || new THREE.PlaneGeometry(this.pw, this.ph), this.mat); m.renderOrder = 2; return m; }
  _spawn(anywhere, x, y, r) {
    const k = Math.random(), rr = r ?? (k < 0.5 ? 0 : k < 0.9 ? 1 : 2);
    this.drops.push({ x: x ?? Math.random() * this.w, y: y ?? (anywhere ? Math.random() : Math.random() * 0.85) * this.h, r: rr + Math.random() * 0.4, vy: 0, vx: 0, hold: 0.5 + Math.random() * 4, slide: 0 });
  }
  // pane metres (x right, y up, centre 0) -> texels
  tx_(x) { return (x / this.pw + 0.5) * this.w; } ty_(y) { return (0.5 - y / this.ph) * this.h; }
  _sweep(b, a0, a1) { // clear the annular sector one blade swept from angle a0 to a1 (pane angles, counter-clockwise from +x)
    const lo = Math.min(a0, a1) - 0.025, hi = Math.max(a0, a1) + 0.025, cx = this.tx_(b.px), cy = this.ty_(b.py), r0 = b.r0 * this.s - 1, r1 = b.r1 * this.s + 1;
    const T = this.tx; T.save(); T.globalCompositeOperation = 'destination-out'; T.beginPath(); T.arc(cx, cy, r1, -hi, -lo); T.arc(cx, cy, r0, -lo, -hi, true); T.closePath(); T.fill(); T.restore();
    for (let i = this.drops.length - 1; i >= 0; i--) { const d = this.drops[i], dx = d.x - cx, dy = cy - d.y, rr = Math.hypot(dx, dy); if (rr < r0 - d.r || rr > r1 + d.r) continue; const a = Math.atan2(dy, dx); if (a >= lo && a <= hi) this.drops.splice(i, 1); }
    b.carry = (b.carry || 0) + Math.abs(a1 - a0);
  }
  _leaveLine(b, a) { // the water a blade pushed ahead of it stays where it turns: a ragged line of beads along the blade
    const n = Math.min(14, Math.round(b.carry * 5)); b.carry = 0; const cx = this.tx_(b.px), cy = this.ty_(b.py);
    for (let i = 0; i < n; i++) { const rr = (b.r0 + Math.random() * (b.r1 - b.r0)) * this.s, aa = a + (Math.random() - 0.5) * 0.05; const x = cx + Math.cos(aa) * rr, y = cy - Math.sin(aa) * rr; if (x >= 0 && x < this.w && y >= 0 && y < this.h && this.drops.length < this.max + 20) this._spawn(false, x, y, Math.random() < 0.7 ? 1 : 2); }
  }
  // st: { rain: bool, blades: [{ px, py, r0, r1, a }] (pane metres / radians; omitted when there are no wipers or they are off) }
  update(dt, st) {
    this.t += dt; const W = this.w, H = this.h, T = this.tx;
    if (st.rain) { this.acc += dt * this.rate; while (this.acc > 1) { this.acc -= 1; if (this.drops.length < this.max) this._spawn(false); } }
    T.fillStyle = 'rgba(146,166,180,0.11)';
    for (let i = this.drops.length - 1; i >= 0; i--) {
      const d = this.drops[i];
      if (!st.rain) { d.r -= dt * 0.06; if (d.r < 0) { this.drops.splice(i, 1); continue; } }
      if (st.rain && !d.slide) { d.hold -= dt; d.r = Math.min(3.4, d.r + dt * 0.03); if (d.hold <= 0 && d.r >= 2 && Math.random() < dt * 0.6 * (d.r - 1.6)) { d.slide = 1; d.vy = 4 + d.r * 3; } }
      if (d.slide) {
        d.vy = Math.min(d.vy + dt * (10 + d.r * 5), 26 + d.r * 8); d.vx += (Math.random() - 0.5) * dt * 10; d.vx *= 0.9;
        const oy = d.y; d.x += d.vx * dt; d.y += d.vy * dt; d.r = Math.max(1, d.r - dt * 0.12);
        for (let y = Math.floor(oy); y < Math.floor(d.y); y++) T.fillRect(Math.round(d.x), y - Math.round(d.r), 1, 1); // a one-texel wet trail
        if (d.vy < 8 && Math.random() < dt * 1.2) { d.slide = 0; d.vy = 0; d.hold = 1.5 + Math.random() * 3; }
        if (d.y > H + 6) { this.drops.splice(i, 1); continue; }
      }
    }
    // a running bead swallows the ones in its way
    for (const d of this.drops) { if (!d.slide) continue; for (let j = this.drops.length - 1; j >= 0; j--) { const e = this.drops[j]; if (e === d || e.slide) continue; const dx = e.x - d.x, dy = e.y - d.y, rr = d.r + e.r + 0.6; if (dx * dx + dy * dy < rr * rr) { d.r = Math.min(4, Math.hypot(d.r, e.r * 0.8)); this.drops.splice(j, 1); } } }
    // wipers: each blade clears what it swept since the last frame; at the turn it leaves the pushed water
    if (st.blades) {
      if (!this.blades) this.blades = st.blades.map((b) => ({ ...b, last: b.a, dir: 0 }));
      st.blades.forEach((b, i) => { const B = this.blades[i]; Object.assign(B, { px: b.px, py: b.py, r0: b.r0, r1: b.r1 }); const da = b.a - B.last; if (Math.abs(da) > 1e-4) { const dir = Math.sign(da); if (B.dir && dir !== B.dir) this._leaveLine(B, B.last); B.dir = dir; this._sweep(B, B.last, b.a); } B.last = b.a; });
    } else this.blades = null;
    // trails dry slowly
    T.save(); T.globalCompositeOperation = 'destination-out'; T.fillStyle = `rgba(0,0,0,${Math.min(1, dt * 0.7)})`; T.fillRect(0, 0, W, H); T.restore();
    this.acc2 += dt; if (this.acc2 < this.interval) return; this.acc2 = 0;
    this._draw();
  }
  _draw() {
    const cx = this.cx; cx.clearRect(0, 0, this.w, this.h); cx.drawImage(this.tr, 0, 0);
    for (const d of this.drops) { const r = Math.max(0, Math.min(4, Math.round(d.r))), sp = sprite(r), x = Math.round(d.x) - r, y = Math.round(d.y) - r; if (d.slide && r > 0) cx.drawImage(sp, x, y, sp.width, sp.height + 1); else cx.drawImage(sp, x, y); }
    this.tex.needsUpdate = true;
  }
  count(test) { return this.drops.filter(test).length; } // debug / tests
}
