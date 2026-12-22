// Layout: an area's rooms and corridors declared as rectangles, plus the doors, openings and windows between them.
// build() derives everything else from that one description, so the parts can never disagree:
//  - floors and ceilings (one per rectangle; rectangles only touch, never overlap)
//  - walls: every rectangle builds the inner half of each of its walls, so two rooms that share a wall can be painted
//    differently and no surface is ever built twice (no z-fighting); walls along z stop at the perpendicular walls
//  - openings cut into both halves, door frames and doors built once per opening
//  - wainscot / skirting strips cut around every opening at floor level
//  - colliders: one per wall piece, full thickness, never doubled on a shared wall
//  - surface dressing (dirt, plates, boards, pipes) with every opening left clear
// Coordinates are area-local; rect y is the floor height (0 by default), h the room height.
import * as THREE from 'three';
import { mat, flat, boxGeo } from '../engine/textures.js';
import { Door } from '../interaction/door.js';
import * as D from './decor.js';
import * as P from './props.js';

const E = 1e-3, EDGES = ['n', 's', 'w', 'e'], OPP = { n: 's', s: 'n', w: 'e', e: 'w' };
const M = (m) => (!m ? mat('concrete') : typeof m === 'string' ? mat(m) : Array.isArray(m) ? mat(m[0], m[2] ? { color: m[1], ...m[2] } : { color: m[1] }) : m); // [name, colour, {clean}]

export class Layout {
  constructor(area, o = {}) {
    this.a = area; this.H = o.h ?? 2.8; this.T = o.t ?? 0.22; this.DT = 0.025; this.R = []; this.by = {}; this.links = []; this.doors = {}; this.named = {};
    area.layout = this; area.rects = this.by;
    area.inRect = (ids, p, dy = 2.2) => { for (const id of [].concat(ids)) { const r = this.by[id]; if (r && p.x > r.x0 && p.x < r.x1 && p.z > r.z0 && p.z < r.z1 && Math.abs(p.y - (area.origin.y + (r.stairs ? Math.min(r.stairs.y0, r.stairs.y1) : r.y))) < (r.stairs ? 8 : dy)) return true; } return false; };
    area.rectAt = (p) => this.R.find((r) => area.inRect(r.id, p)) || null;
    // rect containing a world point anywhere between its floor and ceiling (lamps hang just under the ceiling)
    area.rectAtXYZ = (p) => { const y = p.y - area.origin.y; return this.R.find((r) => p.x > r.x0 && p.x < r.x1 && p.z > r.z0 && p.z < r.z1 && y > (r.stairs ? Math.min(r.stairs.y0, r.stairs.y1) : r.y) - 0.2 && y < r.y + r.h + 0.2) || null; };
    // rects within `depth` links of r (doors, openings, windows; a door that has become wall does not count)
    area.nearRects = (r, depth = 2) => { const out = new Set([r]); let front = [r]; for (let d = 0; d < depth; d++) { const nx = []; for (const q of front) for (const L of this.links) { if (L.closed) continue; const o = L.A === q ? L.B : L.B === q ? L.A : null; if (o && !out.has(o)) { out.add(o); nx.push(o); } } front = nx; } return out; };
    area.center = (id, y = 1.2) => { const r = this.by[id]; return area.W((r.x0 + r.x1) / 2, r.y + y, (r.z0 + r.z1) / 2); };
  }
  rect(id, x0, z0, x1, z1, o = {}) {
    if (this.by[id]) throw new Error('layout: duplicate rect ' + id);
    const r = { kind: 'room', ...o, id, x0: Math.min(x0, x1), x1: Math.max(x0, x1), z0: Math.min(z0, z1), z1: Math.max(z0, z1), i: this.R.length, y: o.y ?? 0, h: o.h ?? this.H, holes: { n: [], s: [], w: [], e: [] } };
    for (const q of this.R) { if (r.x0 < q.x1 - E && r.x1 > q.x0 + E && r.z0 < q.z1 - E && r.z1 > q.z0 + E && Math.abs(r.y - q.y) < Math.max(r.h, q.h)) throw new Error(`layout: ${id} overlaps ${q.id}`); }
    this.R.push(r); this.by[id] = r; return r;
  }
  edgeOf(r, e) {
    const along = e === 'n' || e === 's' ? 'x' : 'z';
    return { r, e, along, fixed: e === 'n' ? r.z0 : e === 's' ? r.z1 : e === 'w' ? r.x0 : r.x1, lo: along === 'x' ? r.x0 : r.z0, hi: along === 'x' ? r.x1 : r.z1, dir: e === 'n' || e === 'w' ? 1 : -1 };
  }
  shared(A, B) {
    for (const e of EDGES) { const a = this.edgeOf(A, e), b = this.edgeOf(B, OPP[e]); if (Math.abs(a.fixed - b.fixed) > E) continue; const lo = Math.max(a.lo, b.lo), hi = Math.min(a.hi, b.hi); if (hi - lo > E) return { e, lo, hi }; }
    return null;
  }
  _link(kind, ida, idb, o) {
    const A = this.by[ida], B = idb ? this.by[idb] : null; if (!A || (idb && !B)) throw new Error('layout: unknown rect ' + (A ? idb : ida));
    let e, lo, hi; if (B) { const s = this.shared(A, B); if (!s) throw new Error(`layout: ${ida} and ${idb} share no edge`); ({ e, lo, hi } = s); } else { e = o.edge; const g = this.edgeOf(A, e); lo = g.lo; hi = g.hi; }
    const L = { ...o, kind, A, B, e, g: this.edgeOf(A, e) };
    // an opening stops T/2 short of each end of the shared span, so the wider side's wall meets the narrower side's wall face (no notch)
    if (kind === 'open') {
      if (o.at != null && o.w) { L.at = o.at; L.w = o.w; L.lo = o.at - o.w / 2; L.hi = o.at + o.w / 2; if (L.lo < lo - E || L.hi > hi + E) throw new Error(`layout: open ${ida}-${idb} at ${o.at} is off the shared edge [${lo},${hi}]`); } // an archway / window of given width
      else { L.lo = o.from ?? lo + (o.full ? 0 : this.T / 2); L.hi = o.to ?? hi - (o.full ? 0 : this.T / 2); }
      L.y0 = Math.max(A.y, B ? B.y : A.y); L.y1 = Math.min(A.y + A.h, B ? B.y + B.h : A.y + A.h); if (o.y != null) L.y0 = A.y + o.y; if (o.h) L.y1 = L.y0 + o.h; // o.y: a sill (a window without a pane)
    }
    else {
      const w = o.w ?? (kind === 'door' ? 0.95 : 1.2); L.w = w; L.at = o.at ?? (lo + hi) / 2; L.lo = L.at - w / 2; L.hi = L.at + w / 2;
      L.y0 = A.y + (o.y ?? (kind === 'glass' ? 0.95 : 0)); L.y1 = L.y0 + (o.h ?? (kind === 'door' ? 2.1 : 1.1));
      if (L.lo < lo - E || L.hi > hi + E) throw new Error(`layout: ${kind} ${ida}-${idb} at ${L.at} is off the shared edge [${lo},${hi}]`);
    }
    A.holes[e].push(L); if (B) B.holes[OPP[e]].push(L);
    this.links.push(L); if (o.name) this.named[o.name] = L; return L;
  }
  open(a, b, o = {}) { return this._link('open', a, b, o); }
  door(a, b, o = {}) { return this._link('door', a, b, o); }   // o: {at, w, h, door: Door options | false, sign, filler, frame, name}
  glass(a, b, o = {}) { return this._link('glass', a, b, o); }  // o: {at, w, y, h}

  build() { const it = this.buildSteps(); while (!it.next().done); return this; }
  *buildSteps() { // the same work in small steps (World.prewarm spreads them over frames)
    for (const r of this.R) this._floorCeil(r); yield;
    let n = 0; for (const r of this.R) { for (const e of EDGES) { this._wall(r, e); this._trim(r, e); } if (++n % 3 === 0) yield; }
    n = 0; for (const L of this.links) { this._parts(L); if (++n % 6 === 0) yield; }
    return this;
  }
  // surface dressing, after the furniture: wall fittings (extinguishers, boards, conduit) keep clear of the spans that
  // furniture and wall pieces have reserved (r.reserved[e] = [{at, w}], filled by place.js)
  dress() { const it = this.dressSteps(); while (!it.next().done); return this; }
  *dressSteps() { let n = 0; for (const r of this.R) { if (r.dress !== false) this._dress(r); if (++n % 4 === 0) yield; } return this; }
  _floorCeil(r) {
    const a = this.a;
    if (r.stairs) { const s = r.stairs; a.stairs(r.x0, r.z0, r.x1, r.z1, s.y0, s.y1, s.axis, { mat: r.floor ?? 'concrete', surface: r.surface ?? 'concrete', steps: s.steps }); }
    else if (r.floor !== null) a.floor(r.x0, r.z0, r.x1, r.z1, { mat: r.floor ?? 'concrete', surface: r.surface ?? 'concrete', y: r.y, texel: r.floorTexel ?? 2 });
    if (r.ceil !== null) a.ceiling(r.x0, r.z0, r.x1, r.z1, r.y + r.h, r.ceil ?? 'ceiling');
  }
  // does edge e of r carry wall at along-coordinate s (i.e. s is not inside a full-height opening)?
  _wallAt(r, e, s) { return !r.holes[e].some((L) => L.kind === 'open' && s > L.lo - E && s < L.hi + E && L.y0 <= r.y + E && L.y1 >= r.y + r.h - E); }
  _corners(r, e, g) { // trimmed span so walls along z stop at the walls along x
    let lo = g.lo, hi = g.hi, tl = false, th = false;
    if (g.along === 'z') { const cx = e === 'w' ? r.x0 : r.x1; if (this._wallAt(r, 'n', cx)) { lo += this.T / 2; tl = true; } if (this._wallAt(r, 's', cx)) { hi -= this.T / 2; th = true; } }
    return { lo, hi, tl, th };
  }
  _neighbours(r, e, g) { // spans of this edge shared with other rectangles: [lo, hi, index]
    const out = []; for (const q of this.R) { if (q === r) continue; const b = this.edgeOf(q, OPP[e]); if (Math.abs(b.fixed - g.fixed) > E) continue; if (Math.abs(q.y - r.y) > Math.max(q.h, r.h)) continue; const lo = Math.max(g.lo, b.lo), hi = Math.min(g.hi, b.hi); if (hi - lo > E) out.push([lo, hi, q.i]); }
    return out;
  }
  _pieces(r, e, lo, hi, cutBelow = Infinity) { // solid wall pieces [s0, s1, yb, yt] between the openings of one edge
    const y0 = r.y, y1 = r.y + r.h, out = []; let cur = lo;
    const hs = r.holes[e].filter((L) => L.hi > lo + E && L.lo < hi - E && L.y0 < cutBelow).sort((p, q) => p.lo - q.lo);
    for (const L of hs) {
      const s0 = Math.max(lo, L.lo), s1 = Math.min(hi, L.hi);
      if (s0 > cur + E) out.push([cur, s0, y0, y1]);
      if (L.y0 > y0 + E) out.push([s0, s1, y0, Math.min(L.y0, y1)]);
      if (L.y1 < y1 - E) out.push([s0, s1, Math.max(L.y1, y0), y1]);
      cur = Math.max(cur, s1);
    }
    if (hi > cur + E) out.push([cur, hi, y0, y1]);
    return out;
  }
  _wall(r, e) {
    if (r.walls && r.walls[e] === false) return;
    const a = this.a, T = this.T, g = this.edgeOf(r, e), { lo, hi } = this._corners(r, e, g), wm = M(r.wall), texel = r.wallTexel ?? 2.8;
    const nb = this._neighbours(r, e, g); const cuts = new Set(); for (const [l, h] of nb) { cuts.add(l); cuts.add(h); }
    for (const [s0, s1, yb, yt] of this._pieces(r, e, lo, hi)) {
      const len = s1 - s0, hh = yt - yb, mid = (s0 + s1) / 2, off = g.fixed + g.dir * T / 4;
      const m = g.along === 'x' ? a.box(mid, (yb + yt) / 2, off, len, hh, T / 2, wm, { texel, jit: false }) : a.box(off, (yb + yt) / 2, mid, T / 2, hh, len, wm, { texel, jit: false });
      m.userData.wall = r.id;
      // colliders: split at neighbour boundaries; a span shared with an earlier rectangle is that rectangle's to build
      const pts = [s0, ...[...cuts].filter((c) => c > s0 + E && c < s1 - E).sort((p, q) => p - q), s1];
      for (let i = 0; i < pts.length - 1; i++) {
        const c0 = pts[i], c1 = pts[i + 1], cm = (c0 + c1) / 2; if (nb.some(([l, h, qi]) => qi < r.i && cm > l && cm < h)) continue;
        if (g.along === 'x') a.addCol(c0, yb, g.fixed - T / 2, c1, yt, g.fixed + T / 2, { occ: 1, tag: 'wall' }); else a.addCol(g.fixed - T / 2, yb, c0, g.fixed + T / 2, yt, c1, { occ: 1, tag: 'wall' });
      }
    }
  }
  _trim(r, e) { // wainscot (r.dado) or skirting (r.skirt) along the floor, cut at every floor-level opening
    const spec = r.dado ? { m: r.dado, h: r.dadoH ?? 0.95, t: this.DT } : r.skirt ? { m: r.skirt, h: 0.1, t: 0.018 } : null;
    if (!spec || (r.walls && r.walls[e] === false) || r.stairs) return;
    const a = this.a, T = this.T, g = this.edgeOf(r, e), c = this._corners(r, e, g);
    let lo = c.lo, hi = c.hi; if (g.along === 'z') { if (c.tl) lo += spec.t; if (c.th) hi -= spec.t; }
    // a strip that ends at a framed opening stops 3 mm short: its end face then lies inside the frame post (coplanar faces flicker)
    const framed = r.holes[e].filter((L) => L.kind === 'glass' || (L.kind === 'door' && L.frame !== false));
    for (let [s0, s1, yb, yt] of this._pieces(r, e, lo, hi, r.y + spec.h)) {
      if (framed.some((L) => Math.abs(L.hi - s0) < E)) s0 += 0.003; if (framed.some((L) => Math.abs(L.lo - s1) < E)) s1 -= 0.003;
      if (yb > r.y + E) continue; const top = Math.min(yt, r.y + spec.h); if (s1 - s0 < 0.05 || top - r.y < 0.02) continue;
      const off = g.fixed + g.dir * (T / 2 + spec.t / 2), mid = (s0 + s1) / 2, hh = top - r.y;
      const m = g.along === 'x' ? a.box(mid, r.y + hh / 2, off, s1 - s0, hh, spec.t, M(spec.m), { cast: false, texel: 1.2, jit: false }) : a.box(off, r.y + hh / 2, mid, spec.t, hh, s1 - s0, M(spec.m), { cast: false, texel: 1.2, jit: false });
      m.userData.trim = r.id;
    }
  }
  // door frame, door, window pane, sign and the optional filler (a wall patch that can replace the door later)
  _parts(L) {
    if (L.kind === 'open') return;
    const a = this.a, T = this.T, g = L.g, along = g.along, fx = g.fixed, A = L.A, B = L.B;
    const P3 = (s, y, n) => (along === 'x' ? [s, y, n] : [n, y, s]);
    const S3 = (ls, h, t) => (along === 'x' ? [ls, h, t] : [t, h, ls]);
    const grp = L.filler ? new THREE.Group() : null; if (grp) a.group.add(grp);
    const box = (s, y, n, ls, h, t, m, o = {}) => { const p = P3(s, y, n), q = S3(ls, h, t); return a.box(p[0], p[1], p[2], q[0], q[1], q[2], m, { cast: false, jit: false, texel: 1, ...o, ...(grp && !o.noGrp ? { parent: grp } : {}) }); };
    const hh = L.y1 - L.y0;
    if (L.kind === 'glass') {
      const pane = box(L.at, L.y0 + hh / 2, fx, L.w, hh, 0.03, mat('glassDirty', { transparent: true, opacity: 0.3, color: 0xb8d4d0 }), { noGrp: true }); pane.renderOrder = 3; pane.userData.glass = true;
      const fm = M(L.frameMat ?? ['metalDark', 0x6a6e66]);
      // the frame reaches 4 mm into the opening on every side, so it covers the wall's own faces there instead of sharing their
      // plane (two surfaces in one plane flicker through each other: the "texture over texture" look on jambs and heads)
      const IN = 0.004;
      box(L.at, L.y0 - 0.02 + IN, fx, L.w + 0.1, 0.04, T + 0.06, fm, { noGrp: true }); box(L.at, L.y1 + 0.02 - IN, fx, L.w + 0.1, 0.04, T + 0.044, fm, { noGrp: true });
      box(L.lo - 0.025 + IN, L.y0 + hh / 2, fx, 0.05, hh, T + 0.04, fm, { noGrp: true }); box(L.hi + 0.025 - IN, L.y0 + hh / 2, fx, 0.05, hh, T + 0.04, fm, { noGrp: true });
      if (along === 'x') a.addCol(L.lo, L.y0, fx - 0.05, L.hi, L.y1, fx + 0.05, { occ: 0.4, view: false, tag: 'glass' }); else a.addCol(fx - 0.05, L.y0, L.lo, fx + 0.05, L.y1, L.hi, { occ: 0.4, view: false, tag: 'glass' });
      return;
    }
    // frame
    const metal = L.door && L.door.metal;
    if (L.frame !== false) {
      const fm = M(L.frameMat ?? (metal ? ['metalDark', 0x6a6e66] : 'woodDark')), ft = T + 2 * this.DT + 0.01; // stands 5 mm proud of the wainscot, so the strip ends hidden inside the post
      // jambs and head reach 4 mm into the opening (they cover the wall's end faces rather than lying in the same plane, which
      // flickered), and the head stands 2 mm prouder than the jambs so their front faces end inside it
      const IN = 0.004;
      box(L.lo - 0.035 + IN, L.y0 + hh / 2, fx, 0.07, hh, ft, fm); box(L.hi + 0.035 - IN, L.y0 + hh / 2, fx, 0.07, hh, ft, fm); box(L.at, L.y1 + 0.035 - IN, fx, L.w + 0.14, 0.07, ft + 0.004, fm);
    }
    // the door
    if (L.door !== false) {
      const sw = L.swing ?? (B ? -g.dir : g.dir), o = { x: along === 'x' ? L.at : fx, z: along === 'x' ? fx : L.at, axis: along, hinge: L.hinge ?? 1, swing: sw, w: L.w, h: hh - 0.02, ...(L.door || {}) };
      L.doorObj = new Door(a, o); if (L.name) this.doors[L.name] = L.doorObj;
    }
    // sign above the door, on one or both faces
    if (L.sign) for (const side of L.signSide === 'both' ? [1, -1] : [L.signSide === 'B' ? -1 : 1]) {
      const room = side > 0 ? A : B; if (!room || room.y + room.h < L.y1 + 0.2 + 0.05 + 0.11 * L.sign.length) continue;
      // the texture has the plate's own proportions at ~210 texels per metre (a 2-line sign used to squeeze 48 texel rows into
      // 16 cm and read as garbled, mirrored-looking letters from a few metres away)
      const nl = L.sign.length, sw = L.signW ?? Math.max(0.5, 0.074 * Math.max(...L.sign.map((t) => t.length)) + 0.16), sh = 0.05 + 0.11 * nl;
      const sp = P.signPlate(L.sign, sw, sh, { bg: L.signBg ?? '#c9c4a8', fg: L.signFg ?? '#1c1c18', size: 17, pw: Math.round(sw * 210), ph: Math.round(sh * 210) });
      const n = fx + g.dir * side * (T / 2 + 0.016); const p = P3(L.at, L.y1 + 0.1 + sh / 2 + 0.04, n); sp.position.set(p[0], p[1], p[2]);
      sp.rotation.y = along === 'x' ? (g.dir * side > 0 ? 0 : Math.PI) : (g.dir * side > 0 ? Math.PI / 2 : -Math.PI / 2); (grp || a.group).add(sp); sp.userData.wallPiece = true;
    }
    // filler: a patch of wall (both halves and both wainscots) that closes the opening when the door "disappears"
    if (L.filler) {
      const fg = new THREE.Group(); fg.visible = false; a.group.add(fg); const half = (side, room) => {
        // exactly the hole: its faces continue the wall's faces, its edges meet the wall pieces (no overlapping faces)
        const n = fx + g.dir * side * T / 4, p = P3(L.at, L.y0 + hh / 2, n), q = S3(L.w, hh, T / 2);
        const m = new THREE.Mesh(boxGeo(q[0], q[1], q[2], (room || A).wallTexel ?? 2.8), M(room ? room.wall : A.wall)); m.position.set(p[0], p[1], p[2]); m.castShadow = true; m.receiveShadow = true; fg.add(m);
        const spec = room && (room.dado ? { m: room.dado, h: room.dadoH ?? 0.95, t: this.DT } : room.skirt ? { m: room.skirt, h: 0.1, t: 0.018 } : null);
        if (spec) { const n2 = fx + g.dir * side * (T / 2 + spec.t / 2), p2 = P3(L.at, L.y0 + spec.h / 2, n2), q2 = S3(L.w + (L.frame !== false ? 0.006 : 0), spec.h, spec.t); const d = new THREE.Mesh(boxGeo(q2[0], q2[1], q2[2], 1.2), M(spec.m)); d.position.set(p2[0], p2[1], p2[2]); fg.add(d); }
      };
      half(1, A); if (!L.fillerOne) half(-1, B); // fillerOne: the other side belongs to another area, which closes its own half
      const col = along === 'x' ? a.addCol(L.lo - 0.07, L.y0, fx - T / 2, L.hi + 0.07, L.y1, fx + T / 2, { occ: 1, tag: 'filler' }) : a.addCol(fx - T / 2, L.y0, L.lo - 0.07, fx + T / 2, L.y1, L.hi + 0.07, { occ: 1, tag: 'filler' });
      col.enabled = false; L.fillerG = fg; L.fillerCol = col; L.frameG = grp;
      // closed = the opening is a plain wall (door, frame and sign gone)
      L.setClosed = (closed) => { L.closed = closed; fg.visible = closed; col.enabled = closed; if (grp) grp.visible = !closed; if (L.doorObj) { if (closed) { L.doorObj.setOpen && L.doorObj.setOpen(0); L.doorObj.remove(); } else L.doorObj.restore(); } a.world.refresh && a.world.refresh(); };
      if (L.filler === 'closed') L.setClosed(true);
    }
  }
  _dress(r) {
    const a = this.a, T = this.T, st = D.STYLES[r.style || 'admin'] || D.STYLES.admin, rand = D.rng(r.seed ?? (r.i * 7919 + 13)), y = r.y, h = r.h, dens = r.density ?? 1;
    if (r.stairs) return;
    const corr = r.kind === 'corridor', dado = !!r.dado, dadoH = r.dadoH ?? 0.95;
    for (const e of EDGES) {
      if (r.walls && r.walls[e] === false) continue;
      const g = this.edgeOf(r, e), len = g.hi - g.lo; if (len < 1.2) continue;
      const gaps = r.holes[e].filter((L) => L.y0 <= y + 1.6).map((L) => ({ at: (L.lo + L.hi) / 2, w: L.hi - L.lo + 0.5 }));
      const busy = gaps.concat((r.reserved && r.reserved[e]) || []);
      const face = { axis: g.along, fixed: g.fixed, dir: g.dir, a0: g.lo + 0.3, a1: g.hi - 0.3 };
      const n = Math.max(1, Math.round((len / (corr ? 3.2 : 3)) * dens));
      D.wallDecals(a, face, st.wall, n, { rand, h, y, inset: T / 2 + 0.006 + rand() * 0.003, gaps, size: corr ? 1.3 : 1.1, minY: dado ? dadoH + 0.03 : null });
      if (!dado && st.bands.length && corr && r.sections !== false) D.wallSections(a, face, { rand, h, y, gaps, bands: st.bands });
      if (r.stuff !== false && len > 4) D.wallStuff(a, face, { rand, h, y, gaps: busy, base: T / 2, lowBase: T / 2 + (dado ? this.DT : 0), dadoH: dado ? dadoH : 0, extinguishers: r.extinguishers ?? (corr ? Math.round(len / 16) : 0), boards: r.boards ?? (corr ? Math.round(len / 14) : 0), plates: 0, conduit: r.conduit && len > 6, vents: r.vents ?? (len > 6 && (!dado || rand() < 0.5) ? 1 : 0), ventY: dado ? h - 0.55 : 0.3 });
    }
    const area = (r.x1 - r.x0) * (r.z1 - r.z0);
    D.floorDecals(a, r.x0 + 0.18, r.z0 + 0.18, r.x1 - 0.18, r.z1 - 0.18, st.floor, Math.max(2, Math.round((area / (corr ? 5 : 12)) * dens)), { rand, y, size: corr ? 1.5 : 1.3 });
    D.ceilingDecals(a, r.x0 + 0.15, r.z0 + 0.15, r.x1 - 0.15, r.z1 - 0.15, y + h, Math.max(1, Math.round((area / 25) * dens)), { rand, size: 1.5 });
    if (st.patches.length && r.patches) D.floorPatches(a, r.x0 + 0.2, r.z0 + 0.2, r.x1 - 0.2, r.z1 - 0.2, st.patches, r.patches, { rand, y });
    if (corr && r.pipes !== false) { // pipes run along the corridor under the ceiling, near one wall
      const alongX = r.x1 - r.x0 >= r.z1 - r.z0, len = alongX ? r.x1 - r.x0 : r.z1 - r.z0, th = 0.07 + rand() * 0.04, py = y + h - 0.2;
      const pm = rand() < 0.5 ? ['rust', 0x8a7458] : ['metalDark', 0x5a5a52], side = (alongX ? r.z0 : r.x0) + T / 2 + 0.16;
      if (alongX) a.box((r.x0 + r.x1) / 2, py, side, len, th, th, pm, { cast: false, texel: 1, jit: false }); else a.box(side, py, (r.z0 + r.z1) / 2, th, th, len, pm, { cast: false, texel: 1, jit: false });
      for (let s = 0.8 + rand(); s < len - 0.5; s += 2.4 + rand() * 1.4) { const c = (alongX ? r.x0 : r.z0) + s; if (alongX) a.box(c, py + th / 2 + 0.06, side, 0.05, 0.12, th + 0.04, ['metalDark', 0x333330], { cast: false, jit: false }); else a.box(side, py + th / 2 + 0.06, c, th + 0.04, 0.12, 0.05, ['metalDark', 0x333330], { cast: false, jit: false }); }
    }
    if (r.holesCeil) D.ceilingFeatures(a, r.x0 + 1, r.z0 + 0.4, r.x1 - 1, r.z1 - 0.4, y + h, { rand, holes: r.holesCeil, seams: false });
    // ventilation grilles in the ceiling: one every ten metres or so of corridor, one in a room of any size
    if (r.ceilVents !== false) {
      const alongX = r.x1 - r.x0 >= r.z1 - r.z0, L = alongX ? r.x1 - r.x0 : r.z1 - r.z0, W2 = alongX ? r.z1 - r.z0 : r.x1 - r.x0;
      const nv = corr ? Math.max(1, Math.round(L / 10)) : area > 9 ? 1 : 0, cy = y + h, vm = ['metal', 0x8a8c84];
      for (let i = 0; i < nv && W2 > 1.2; i++) {
        const s0 = (alongX ? r.x0 : r.z0) + (L / nv) * (i + 0.3 + rand() * 0.4), c0 = (alongX ? r.z0 + r.z1 : r.x0 + r.x1) / 2 + (corr ? 0 : (rand() - 0.5) * W2 * 0.4);
        const cx = alongX ? s0 : c0, cz = alongX ? c0 : s0, gw = 0.5, gd = 0.5;
        a.box(cx, cy - 0.012, cz, gw, 0.02, gd, ['black', 0x050505], { cast: false, jit: false });                     // the dark duct behind
        for (const [ox, oz, w, d] of [[0, -gd / 2, gw + 0.04, 0.03], [0, gd / 2, gw + 0.04, 0.03], [-gw / 2, 0, 0.03, gd], [gw / 2, 0, 0.03, gd]]) a.box(cx + ox, cy - 0.03, cz + oz, w, 0.025, d, vm, { cast: false, jit: false }); // frame
        for (let k = 1; k < 6; k++) a.box(cx, cy - 0.035, cz - gd / 2 + (gd / 6) * k, gw, 0.03, 0.012, vm, { cast: false, jit: false }); // slats
        (a.rawSpots ||= []).push({ kind: 'vent', local: [cx, cy - 0.15, cz], parent: null }); // something moves in the duct (audio/objscares.js)
      }
    }
  }
}
