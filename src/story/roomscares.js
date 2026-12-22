// Room scares: things that happen in a room while the player has their back to them.
//  fall   - an object slides off a table / shelf behind the player and hits the floor (it stays there, lying flat)
//  books  - two to four books fall off a shelf behind, one after another
//  slam   - the door the player came through slams shut behind them
//  scream - a scream comes from the corridor outside
//  roll   - a can rolls across the floor behind the player
//  creak  - a locker door behind the player slowly creaks open
// Which rooms hold one, and the order the kinds are tried in, is drawn per playthrough (seeded in the save); each room's
// scare fires once, only while nothing scripted is going on, never right after another scare or a random sound.
import * as THREE from 'three';
import { boxGeo, mat, flat } from '../engine/textures.js';
import { roomSpots, floorFree, clearAbove } from '../world/surfaces.js';

const rng = (s) => () => ((s = (s * 16807) % 2147483647) / 2147483647);
const hash = (str) => { let h = 2166136261; for (let i = 0; i < str.length; i++) h = Math.imul(h ^ str.charCodeAt(i), 16777619); return (h >>> 0) % 2147483646 + 1; };
const _v = new THREE.Vector3(), _f = new THREE.Frustum(), _m = new THREE.Matrix4(), _s = new THREE.Sphere();
const WEIGHT = { fall: 4, books: 3, slam: 3, scream: 1.4, roll: 2, creak: 2 };

// ---------- the objects that fall ----------
function bookMesh(r) {
  const g = new THREE.Group(), w = 0.15 + r() * 0.05, d = 0.21 + r() * 0.05, t = 0.025 + r() * 0.02, col = [0x4a2a22, 0x23344a, 0x2f3d2a, 0x5a4a30, 0x3a3434, 0x6a5a3a][Math.floor(r() * 6)];
  const cm = mat('plastic', { color: col }), b = (x, y, z, sx, sy, sz, m) => { const q = new THREE.Mesh(boxGeo(sx, sy, sz, 1), m); q.position.set(x, y, z); q.castShadow = true; g.add(q); };
  b(0, t / 2 - 0.002, 0, w, 0.004, d, cm); b(0, -t / 2 + 0.002, 0, w, 0.004, d, cm); b(-w / 2 + 0.002, 0, 0, 0.004, t, d, cm); // covers and spine
  b(0.002, 0, 0, w - 0.012, t - 0.0095, d - 0.01, mat('paper', { color: 0xd8d0b8 })); // the pages, a hair inside the covers (no shared faces)
  g.userData.half = t / 2; g.userData.size = [w, t, d]; return g;
}
function canMesh() { const g = new THREE.Group(), q = new THREE.Mesh(new THREE.CylinderGeometry(0.037, 0.037, 0.115, 10), mat('metal', { color: 0x9a948a })); q.castShadow = true; g.add(q); g.userData.half = 0.0575; g.userData.size = [0.074, 0.115, 0.074]; g.userData.round = 0.037; return g; }
function mugMesh() {
  const g = new THREE.Group(), m = mat('plastic', { color: 0xd8d4c8 }), q = new THREE.Mesh(new THREE.CylinderGeometry(0.042, 0.038, 0.095, 10), m); q.castShadow = true; g.add(q);
  const h = new THREE.Mesh(boxGeo(0.014, 0.06, 0.035, 1), m); h.position.set(0.05, 0, 0); g.add(h); g.userData.half = 0.0475; g.userData.size = [0.1, 0.095, 0.084]; g.userData.round = 0.042; return g;
}
function trayMesh() {
  const g = new THREE.Group(), m = mat('metal', { color: 0xb8bcb8 }), b = (x, y, z, sx, sy, sz) => { const q = new THREE.Mesh(boxGeo(sx, sy, sz, 1), m); q.position.set(x, y, z); q.castShadow = true; g.add(q); };
  b(0, -0.008, 0, 0.36, 0.004, 0.26); b(0, 0.002, -0.128, 0.36, 0.016, 0.004); b(0, 0.002, 0.128, 0.36, 0.016, 0.004); b(-0.178, 0.002, 0, 0.004, 0.016, 0.252); b(0.178, 0.002, 0, 0.004, 0.016, 0.252);
  const im = mat('metal', { color: 0xd0d0d0 }); for (let i = 0; i < 3; i++) { const q = new THREE.Mesh(boxGeo(0.13, 0.004, 0.012, 1), im); q.position.set(-0.05 + i * 0.04, -0.004, -0.06 + i * 0.05); q.rotation.y = 0.2 * i; g.add(q); }
  g.userData.half = 0.01; g.userData.size = [0.36, 0.02, 0.26]; return g;
}
function boxMesh(r) {
  const g = new THREE.Group(), w = 0.3 + r() * 0.06, h = 0.2 + r() * 0.06, d = 0.24 + r() * 0.04, q = new THREE.Mesh(boxGeo(w, h, d, 1), mat('plastic', { color: 0x8a6c48 })); q.castShadow = true; g.add(q);
  const lab = new THREE.Mesh(boxGeo(0.1, 0.05, 0.002, 1), mat('paper', { color: 0xd8d4c4 })); lab.position.set(0, 0.02, d / 2 + 0.0015); g.add(lab);
  g.userData.half = h / 2; g.userData.size = [w, h, d]; return g;
}
function binderMesh(r) {
  const g = new THREE.Group(), q = new THREE.Mesh(boxGeo(0.3, 0.055, 0.25, 1), mat('plastic', { color: [0x2a3a5a, 0x5a2a2a, 0x2a4a3a, 0x3a3a3a][Math.floor(r() * 4)] })); q.castShadow = true; g.add(q);
  const lab = new THREE.Mesh(boxGeo(0.002, 0.03, 0.08, 1), mat('paper', { color: 0xe0dccc })); lab.position.set(-0.1515, 0, 0); g.add(lab);
  g.userData.half = 0.0275; g.userData.size = [0.3, 0.055, 0.25]; return g;
}
const KIND_OBJ = {
  admin: ['book', 'binder', 'can', 'box', 'book'], medical: ['tray', 'can', 'book', 'tray', 'binder'], archive: ['book', 'book', 'binder', 'box'],
  hall: ['book', 'binder', 'can', 'box'], ground: ['can', 'binder', 'book', 'box'],
};
// a recording if one was dropped in (name, or name_0, name_1...), else the synthesized stand-in or the nearest existing sound
const sfx = (A, base, n, fb) => (A.samples[base] ? base : A.samples[base + '_0'] ? `${base}_${Math.floor(Math.random() * n)}` : fb);
function soundFor(A, kind, r) {
  if (kind === 'book' || kind === 'binder') return sfx(A, 'bookFall', 3, `bookFall_${Math.floor(r() * 3)}`);
  if (kind === 'box') return sfx(A, 'fallBox', 2, 'fallBox_0');
  if (kind === 'can') return sfx(A, 'canRoll', 1, 'scareBottle');
  if (kind === 'tray') return sfx(A, 'fallMetal', 2, 'scareTray');
  return 'scareBottle';
}
function makeObj(kind, r) { return kind === 'book' ? bookMesh(r) : kind === 'binder' ? binderMesh(r) : kind === 'box' ? boxMesh(r) : kind === 'can' ? canMesh() : kind === 'mug' ? mugMesh() : trayMesh(); }

// every material the falling things use, made at start-up so the shader prewarm covers them (no compile when one falls)
function warmMats() {
  for (const c of [0x4a2a22, 0x23344a, 0x2f3d2a, 0x5a4a30, 0x3a3434, 0x6a5a3a, 0xd8d4c8, 0x8a6c48, 0x2a3a5a, 0x5a2a2a, 0x2a4a3a, 0x3a3a3a]) mat('plastic', { color: c });
  for (const c of [0xd8d0b8, 0xd8d4c4, 0xe0dccc]) mat('paper', { color: c });
  for (const c of [0x9a948a, 0xb8bcb8, 0xd0d0d0]) mat('metal', { color: c });
}
export class RoomScares {
  constructor(G) { warmMats(); this.G = G; this.room = null; this.inT = 0; this.since = 999; this.check = 0; this.busy = false; this.log = []; G.addTicker((dt) => this.update(dt)); }
  get st() { const s = this.G.state; if (!s.rsc) s.rsc = { seed: 1 + Math.floor(Math.random() * 2e9), fired: {} }; return s.rsc; }
  // the room the player stands in: a Layout rect, or one of the guard post's zones on the ground floor
  roomAt(p) {
    for (const a of this.G.world.active) {
      if (!a.group.visible) continue;
      if (a.layout) { const lx = p.x - a.origin.x, lz = p.z - a.origin.z; for (const r of a.layout.R) if (lx >= r.x0 && lx <= r.x1 && lz >= r.z0 && lz <= r.z1 && Math.abs(p.y - (a.origin.y + r.y)) < 1.2) return { a, r, key: a.name + ':' + r.id, box: { x0: r.x0 + a.origin.x, x1: r.x1 + a.origin.x, z0: r.z0 + a.origin.z, z1: r.z1 + a.origin.z }, floorY: a.origin.y + r.y, corridor: r.kind === 'corridor' }; }
      else if (a.name === 'ground') for (const z of a.zones) if ((z.name === 'lobby' || z.name === 'electric') && p.x >= z.min.x && p.x <= z.max.x && p.z >= z.min.z && p.z <= z.max.z && p.y > z.min.y && p.y < z.max.y) return { a, r: null, key: 'ground:' + z.name, box: { x0: z.min.x, x1: z.max.x, z0: z.min.z, z1: z.max.z }, floorY: a.origin.y, corridor: false };
    }
    return null;
  }
  // per room: does it hold a scare, and which kinds, in which order (seeded)
  plan(room) {
    const r = rng(hash(this.st.seed + '|' + room.key)); if (r() > (room.corridor ? 0.38 : 0.55)) return null;
    const kinds = Object.keys(WEIGHT).filter((k) => !(room.corridor && (k === 'books' || k === 'creak'))), order = [];
    while (kinds.length) { let s = 0; for (const k of kinds) s += WEIGHT[k]; let x = r() * s; let i = 0; for (; i < kinds.length - 1; i++) { x -= WEIGHT[kinds[i]]; if (x <= 0) break; } order.push(kinds.splice(i, 1)[0]); }
    const pl = { order, dwell: 2.2 + r() * 4, r, spots: [], ready: false };
    pl.gen = roomSpots(this.G.world, room.a.group, room.box, room.floorY, { hmin: 0.5, hmax: 2.05, minFree: 3, inset: 0.09, need: 0.1, foot: 0.06 }, pl.spots); // furniture tops, a little each frame
    return pl;
  }
  update(dt) {
    const G = this.G; this.since += dt; if (this.busy) return;
    const P = G.player, room = this.roomAt(P.pos);
    if (!room || !this.room || room.key !== this.room.key) { this.room = room; this.inT = 0; this.cur = room && !this.st.fired[room.key] ? this.plan(room) : null; return; }
    if (this.cur && !this.cur.ready) { const t0 = performance.now(); try { while (performance.now() - t0 < 1.5) { if (this.cur.gen.next().done) { this.cur.ready = true; break; } } } catch (e) { console.warn(e); this.cur.ready = true; } }
    this.inT += dt; if (!this.cur || !this.cur.ready || this.inT < this.cur.dwell) return;
    if ((this.check -= dt) > 0) return; this.check = 0.3;
    const S = G.scares; if (!S || !S.allowed() || S.since < 8 || this.since < 28) return;
    for (const k of this.cur.order) { const go = this['try_' + k](room, this.cur.r); if (go) { this.fire(room, k, go); return; } }
  }
  async fire(room, kind, go) {
    const G = this.G; this.busy = true; this.st.fired[room.key] = kind; this.since = 0; this.cur = null; this.log.push(room.key + ' ' + kind);
    const S = G.scares; if (S) { S.since = 0; S.next = Math.max(S.next, 14); }
    // Daniel startles: the heart jumps (fear spikes, then settles)
    const delay = { fall: 0.85, books: 0.85, slam: 0.45, scream: 0.9, roll: 0.6, creak: 1.4 }[kind] ?? 0.8;
    setTimeout(() => { if (!G.started) return; G.fear = Math.min(1, (G.fear || 0) + (kind === 'roll' || kind === 'creak' ? 0.2 : 0.4)); }, delay * 1000); // (no gasp: the owner asked for Daniel not to gasp at every scare)
    try { await go(); } catch (e) { if (e && e.message) console.warn(e); } finally { this.busy = false; G.save && G.save(); }
  }
  // ---------- checks ----------
  _eye() { return this.G.player.camera.position; }
  _behind(p, minDot = -0.35) { const e = this._eye(), f = this.G.player.flatForward; _v.set(p.x - e.x, 0, p.z - e.z).normalize(); return f.x * _v.x + f.z * _v.z < minDot; }
  _unseen(p, r = 0.35) { const c = this.G.player.camera; c.updateMatrixWorld(); _m.multiplyMatrices(c.projectionMatrix, c.matrixWorldInverse); _f.setFromProjectionMatrix(_m); _s.center.copy(p); _s.radius = r; return !_f.intersectsSphere(_s); }
  _dist(p) { const e = this._eye(); return Math.hypot(p.x - e.x, p.z - e.z); }
  // a spot on a furniture top behind the player, with free floor below its edge for the thing to land on
  _topBehind(room, rnd, o = {}) {
    const G = this.G, w = G.world, e = this._eye(), list = this.cur.spots.slice().sort(() => rnd() - 0.5);
    for (const q of list) {
      const { c, e: ed, sp } = q, h = c.maxY - room.floorY; if (h < (o.hmin ?? 0.5) || h > (o.hmax ?? 2.05)) continue;
      const d = Math.hypot(sp.x - e.x, sp.z - e.z); if (d < 1.3 || d > 6.5) continue;
      const S0 = new THREE.Vector3(sp.x, sp.y, sp.z), L = new THREE.Vector3(sp.x + ed.n[0] * 0.42, room.floorY, sp.z + ed.n[1] * 0.42);
      if (!this._behind(S0) || !this._behind(L) || !this._unseen(S0) || !this._unseen(L)) continue;
      if (!floorFree(w, L.x, L.z, room.floorY, 0.2)) continue;
      if (w.rayBlocked(e, _v.set(L.x, L.y + 0.3, L.z))) continue; // it lands where the player can see it when they turn round
      return { c, ed, sp: S0, L };
    }
    return null;
  }
  // ---------- the scares ----------
  try_fall(room, rnd) {
    const kinds = KIND_OBJ[room.a.name] || KIND_OBJ.admin, kind = kinds[Math.floor(rnd() * kinds.length)];
    const t = this._topBehind(room, rnd, kind === 'box' ? { hmin: 1.0 } : {}); if (!t) return null;
    return () => this._drop(room, [{ kind, t, delay: 0 }], rnd);
  }
  try_books(room, rnd) {
    const t = this._topBehind(room, rnd, { hmin: 0.85 }); if (!t) return null;
    const n = 2 + Math.floor(rnd() * 3), list = []; for (let i = 0; i < n; i++) list.push({ kind: 'book', t, delay: i * (0.12 + rnd() * 0.25), off: (i - (n - 1) / 2) * 0.17 });
    return () => this._drop(room, list, rnd, true);
  }
  async _drop(room, list, rnd, books = false) {
    const G = this.G, A = G.audio, a = room.a; const tumble = books && !!A.samples.booksTumble;
    if (tumble) A.play('booksTumble', { pos: list[0].t.L.clone().setY(room.floorY + 0.3), vol: 1.1, ref: 2.5, reverb: 0.35 });
    const runs = list.map((q) => new Promise((res) => setTimeout(() => this._one(room, q, rnd, !tumble).then(res, res), q.delay * 1000)));
    G.scares.watch = { pos: list[0].t.L.clone(), t: 0 };
    await Promise.all(runs);
  }
  // one object: slides over the edge, tips, falls, bounces once, then lies still on its widest face (a can on its side,
  // rolling a little) exactly on the floor
  _one(room, q, rnd, sound = true) {
    const G = this.G, a = room.a, { ed, sp } = q.t, obj = makeObj(q.kind, rnd), half = obj.userData.half, size = obj.userData.size, round = obj.userData.round, n = new THREE.Vector3(ed.n[0], 0, ed.n[1]);
    const along = new THREE.Vector3(-n.z, 0, n.x), start = sp.clone(); if (q.off) { start.addScaledVector(along, q.off); if (!floorFree(G.world, start.x + n.x * 0.42, start.z + n.z * 0.42, room.floorY, 0.15)) start.addScaledVector(along, -q.off); }
    start.y = sp.y + half + 0.001;
    const yaw = Math.atan2(n.x, n.z) + (rnd() - 0.5) * 0.6; obj.rotation.set(0, yaw, 0); a.group.add(obj); obj.position.copy(start).sub(a.origin);
    const p = start.clone(), v = new THREE.Vector3(), tipAxis = new THREE.Vector3().crossVectors(new THREE.Vector3(0, 1, 0), n).normalize(), qd = new THREE.Quaternion(), q0 = obj.quaternion.clone();
    let phase = 0, t = 0, ang = 0, w = 7 + rnd() * 5, slid = 0, Q1 = null; const slide = 0.1 + 0.05 * rnd(), floorY = room.floorY;
    const hit = (vol) => { if (!sound) return; G.audio.play(soundFor(G.audio, q.kind, rnd), { pos: p.clone(), vol, ref: 2, rand: 0.06, reverb: 0.3 }); };
    const AX = [new THREE.Vector3(1, 0, 0), new THREE.Vector3(0, 1, 0), new THREE.Vector3(0, 0, 1)], wv = new THREE.Vector3();
    const settleTarget = () => { // the smallest turn that puts it flat: the local axis nearest to vertical becomes vertical (round: the axis becomes level)
      const cur = obj.quaternion.clone(), qq = new THREE.Quaternion(); let restH;
      if (round) { wv.copy(AX[1]).applyQuaternion(cur); const lv = new THREE.Vector3(wv.x, 0, wv.z); if (lv.lengthSq() < 1e-4) lv.copy(n); lv.normalize(); qq.setFromUnitVectors(wv.normalize(), lv); restH = round; }
      else { let bi = 0, bv = -1; for (let i = 0; i < 3; i++) { wv.copy(AX[i]).applyQuaternion(cur); if (Math.abs(wv.y) > bv) { bv = Math.abs(wv.y); bi = i; } } wv.copy(AX[bi]).applyQuaternion(cur).normalize(); qq.setFromUnitVectors(wv, new THREE.Vector3(0, Math.sign(wv.y) || 1, 0)); restH = size[bi] / 2; }
      return { from: cur, to: qq.multiply(cur), y0: p.y, y1: floorY + restH + 0.0015 };
    };
    return new Promise((res) => {
      const off = G.addTicker((dt) => {
        dt = Math.min(dt, 0.04); t += dt;
        if (phase === 0) { // slides to the edge
          const s = Math.min(slide - slid, dt * 0.8); slid += s; p.addScaledVector(n, s); if (slid >= slide - 1e-4) { phase = 1; v.copy(n).multiplyScalar(0.5 + rnd() * 0.3); v.y = 0.12; }
        } else if (phase === 1 || phase === 2) { // in the air (2 = after the bounce)
          v.y -= 9.8 * dt; p.addScaledVector(v, dt); ang += w * dt; if (round && phase === 1) ang = Math.min(ang, Math.PI / 2);
          qd.setFromAxisAngle(tipAxis, ang); obj.quaternion.copy(qd).multiply(q0);
          // the lowest point of the turning object below its centre (box corners / cylinder rim)
          let low = 0; for (const sx of [-1, 1]) for (const sy of [-1, 1]) for (const sz of [-1, 1]) { wv.set(sx * size[0] / 2, sy * size[1] / 2, sz * size[2] / 2).applyQuaternion(obj.quaternion); low = Math.max(low, -wv.y); }
          if (p.y - low <= floorY && v.y < 0) {
            p.y = floorY + low;
            if (phase === 1) { hit(q.kind === 'box' ? 1.3 : 1.1); v.y = -v.y * 0.2; v.x *= 0.35; v.z *= 0.35; w *= 0.3; phase = 2; if (t > 0) this._shakeIfClose(p); }
            else { phase = 3; t = 0; Q1 = settleTarget(); }
          }
        } else if (phase === 3) { // settles
          const k = Math.min(1, t / 0.16); obj.quaternion.slerpQuaternions(Q1.from, Q1.to, k); p.y = Q1.y0 + (Q1.y1 - Q1.y0) * k;
          if (k >= 1) { if (round) { phase = 4; t = 0; wv.copy(AX[1]).applyQuaternion(obj.quaternion); v.set(wv.z, 0, -wv.x).normalize(); if (v.x * n.x + v.z * n.z < 0) v.negate(); v.multiplyScalar(0.4); } else phase = 5; } // it rolls across its own axis
        } else if (phase === 4) { // a round thing rolls on a little over free floor
          const sp2 = v.length(); if (sp2 < 0.02 || t > 2.5) phase = 5;
          else { const nx = p.x + v.x * dt, nz = p.z + v.z * dt; if (floorFree(G.world, nx, nz, floorY, 0.07)) { p.x = nx; p.z = nz; obj.rotateOnWorldAxis(wv.set(v.z, 0, -v.x).normalize(), (sp2 * dt) / round); } else v.set(0, 0, 0); v.multiplyScalar(Math.exp(-dt * 1.4)); }
        }
        obj.position.copy(p).sub(a.origin);
        if (phase === 5) { off(); res(); }
      });
    });
  }
  _shakeIfClose(p) { const G = this.G; if (this._dist(p) < 2.2) G.player.shake = Math.max(G.player.shake || 0, 0.04); }
  try_slam(room) {
    const G = this.G, a = room.a; if (!a.layout || !room.r) return null; const e = this._eye();
    for (const L of a.layout.links) {
      const d = L.doorObj; if (!d || L.kind !== 'door' || (L.A !== room.r && L.B !== room.r)) continue;
      if (d.removed || d.locked || d.barricaded || d.onClose || d.amount < 0.45 || d.target < 0.45 || L.closed) continue;
      const c = d.center, dist = Math.hypot(c.x - e.x, c.z - e.z); if (dist < 2.2 || dist > 9) continue;
      if (!this._behind(c, -0.25) || !this._unseen(c, 0.9)) continue;
      return async () => {
        d.setOpen(0, { slam: true, silent: true }); await G.until(() => d.amount <= 0.001, 2.5).catch(() => {});
        const A = G.audio, k = sfx(A, 'doorSlam', 2, `doorSlam_${Math.floor(Math.random() * 2)}`);
        A.play(k, { pos: c.clone(), vol: 1.25, ref: 3, reverb: 0.45 }); if (d.snd === 'metal') A.play('scareMetalDoor', { pos: c.clone(), vol: 0.6, ref: 3 });
        G.player.shake = Math.max(G.player.shake || 0, 0.12); G.scares.watch = { pos: c.clone(), t: 0 };
      };
    }
    return null;
  }
  try_scream(room) {
    const G = this.G, e = this._eye(), w = G.world;
    // a point 7-16 m away down an open way (no more than one wall between), preferably behind or to the side
    let best = null; for (let i = 0; i < 18; i++) { const ang = Math.random() * 6.283, dd = 7 + Math.random() * 9, p = new THREE.Vector3(e.x + Math.sin(ang) * dd, e.y - 0.1, e.z + Math.cos(ang) * dd); if (w.groundAt(p.x, p.z, e.y - 1.6) === null) continue; const occ = w.occluder(e, p); if (occ > 1) continue; const s = (this._behind(p, 0.2) ? 2 : 0) + (occ === 1 ? 1 : 0); if (!best || s > best.s) best = { p, s }; }
    if (!best) return null;
    return async () => { const A = G.audio, has = !!(A.samples.screamHall_0 || A.samples.screamHall); A.play(has ? sfx(A, 'screamHall', 2, 'scream') : (Math.random() < 0.5 ? 'scream' : 'screamLow'), { pos: best.p, vol: has ? 1.1 : 0.55, ref: 4, reverb: 0.6, rate: has ? 1 : 0.82 + Math.random() * 0.12, lp: has ? undefined : 2600 }); };
  }
  try_roll(room, rnd) {
    const G = this.G, e = this._eye(), f = G.player.flatForward;
    for (let i = 0; i < 10; i++) {
      const ang = Math.PI + (rnd() - 0.5) * 1.4, d = 2 + rnd() * 2.2, c = Math.cos(ang), s = Math.sin(ang);
      const p = new THREE.Vector3(e.x + (f.x * c - f.z * s) * d, room.floorY, e.z + (f.x * s + f.z * c) * d);
      if (p.x < room.box.x0 + 0.3 || p.x > room.box.x1 - 0.3 || p.z < room.box.z0 + 0.3 || p.z > room.box.z1 - 0.3) continue;
      if (!floorFree(G.world, p.x, p.z, room.floorY, 0.25) || !this._unseen(p, 0.4) || G.world.rayBlocked(e, _v.set(p.x, p.y + 0.3, p.z))) continue;
      return async () => {
        const obj = canMesh(), a = room.a, yaw = rnd() * 6.283, dir = new THREE.Vector3(Math.sin(yaw), 0, Math.cos(yaw)); obj.rotation.set(0, yaw, Math.PI / 2); a.group.add(obj); // on its side, rolling across its own axis
        const q = p.clone(); q.y = room.floorY + 0.037; obj.position.copy(q).sub(a.origin);
        const A = G.audio; A.play(sfx(A, 'canRoll', 1, 'scareBottle'), { pos: q.clone(), vol: 0.9, ref: 2, rand: 0.06, reverb: 0.3 }); G.scares.watch = { pos: q.clone(), t: 0 };
        let sp = 0.7 + rnd() * 0.3; await new Promise((res) => { let t = 0; const off = G.addTicker((dt) => { t += dt; const nx = q.x + dir.x * sp * dt, nz = q.z + dir.z * sp * dt; if (sp > 0.03 && t < 4 && floorFree(G.world, nx, nz, room.floorY, 0.06)) { q.x = nx; q.z = nz; obj.rotateOnWorldAxis(_v.set(dir.z, 0, -dir.x), (sp * dt) / 0.037); sp *= Math.exp(-dt * 0.9); obj.position.copy(q).sub(a.origin); } else { off(); res(); } }); });
      };
    }
    return null;
  }
  try_creak(room) {
    const G = this.G, a = room.a, e = this._eye(); if (!a.lockers) return null;
    for (const lk of a.lockers) {
      if (lk.open || lk.busy || lk.hidden || lk.creaked) continue; const p = lk.group.getWorldPosition(new THREE.Vector3()); p.y += 1;
      if (p.x < room.box.x0 - 0.5 || p.x > room.box.x1 + 0.5 || p.z < room.box.z0 - 0.5 || p.z > room.box.z1 + 0.5) continue;
      const dd = this._dist(p); if (dd < 1.5 || dd > 7 || !this._behind(p) || !this._unseen(p, 0.6)) continue;
      return async () => {
        lk.creaked = true; lk.busy = true; const A = G.audio; A.play(sfx(A, 'cabinetCreak', 1, 'metalCreak'), { pos: p, vol: 1.0, ref: 2, rate: 0.9, reverb: 0.3 }); G.scares.watch = { pos: p.clone(), t: 0 };
        await new Promise((res) => { let t = 0; const off = G.addTicker((dt) => { t += dt; const k = Math.min(1, t / 2.6); lk.door.rotation.y = -1.9 * (1 - Math.pow(1 - k, 2)); if (k >= 1) { off(); res(); } }); });
        lk.open = true; lk.busy = false;
      };
    }
    return null;
  }
}
