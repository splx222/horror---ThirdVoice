// Chapter V area. Origin (0,-42,0); everything below is in local coordinates (x and z are the world's).
//   K1..K5  the winding service corridor from the video library to the hall: it turns four times, has a locked dead end
//           and a collapsed one. During Scene 14 it turns, segment by segment, into the wallpapered hallway of his
//           childhood home, and three rooms of that home appear behind doors that were not there (R1 living room,
//           R2 kitchen, R3 playroom).
//   HG / HC the central experiment hall: the observation gallery (east) and the reconstruction chamber (west) behind the
//           thick glass.
//   A1..A5  route A and B1..B5 route B: two winding service corridors from the hall to the control room (the chase),
//           each with two heavy doors; one of them collapses (random per playthrough).
//   KC      the control room with the final panel; EX the emergency exit stair behind it.
import { makeFigure } from '../figures.js';
import * as THREE from 'three';
import { Area } from '../area.js';
import { Layout } from '../layout.js';
import { placer } from '../place.js';
import { furnishHall } from '../furnish.js';
import * as P from '../props.js';
import * as F from '../furnish.js';
import { leaf } from '../furnish.js';
import { mat, flat, glow, boxGeo } from '../../engine/textures.js';
import { addLocker, addButton } from '../../interaction/devices.js';
import { placeItem } from './ground.js';

export const HALL_MOOD = { fog: [0x101818, 0.026], ambient: [0x7a9094, 2.2], hemi: [0x8aa4a8, 0x2a3436, 1.5], bg: 0x101818 };
export const HALL_RED = { fog: [0x200806, 0.032], ambient: [0xa03424, 2.0], hemi: [0xb03a28, 0x3a1410, 1.2], bg: 0x200806 };
export const HOME_MOOD = { fog: [0x30241a, 0.02], ambient: [0xc8a070, 1.4], hemi: [0xe8c890, 0x5a4028, 0.9], bg: 0x30241a };

const PI = Math.PI, CW = ['concreteDark', 0x9aa098], WPm = ['wallpaper', 0xd0b888];
export const HALL_CORRIDORS = ['K1', 'K2', 'K3', 'K4', 'K5'];

export function* buildHall(G, world) {
  const a = new Area(world, 'hall', [0, -42, 0], HALL_MOOD);
  const L = new Layout(a, { h: 2.8 });
  const corr = (o = {}) => ({ kind: 'corridor', floor: 'concrete', surface: 'concrete', floorTexel: 1.6, wall: CW, wallTexel: 2.4, ceil: 'concreteDark', style: 'concrete', stuff: false, sections: false, ...o });
  const home = (o = {}) => ({ kind: 'room', floor: 'floorWood', surface: 'wood', floorTexel: 2, wall: WPm, wallTexel: 1.6, ceil: ['plaster', 0xe0d0b0], dado: ['woodDark', 0xa88a60], dadoH: 0.9, style: 'room', dress: false, ...o });
  const hall = (o = {}) => ({ kind: 'room', h: 6, wall: CW, wallTexel: 2.8, ceil: 'concreteDark', style: 'concrete', stuff: false, density: 1.5, patches: 5, ...o });

  // ---------------- rectangles ----------------
  L.rect('K1', -240, -40.4, -232, -37.6, corr({ seed: 201 }));
  L.rect('K2', -242.8, -55, -240, -37.6, corr({ seed: 202 }));
  L.rect('K3', -252, -50, -242.8, -47.2, corr({ seed: 203 }));
  L.rect('K4', -254.8, -53, -252, -34, corr({ seed: 204 }));
  L.rect('K5', -262, -36.8, -254.8, -34, corr({ seed: 205 }));
  L.rect('R1', -240, -37.6, -233, -31, home({ seed: 206 }));                         // the living room
  L.rect('R2', -251, -56, -244, -50, home({ seed: 207, wall: ['wallpaper', 0xc8c098], floor: 'linoleum', surface: 'tile' })); // the kitchen
  L.rect('R3', -252, -45.8, -245.4, -39.4, home({ seed: 208, wall: ['wallpaper', 0xb8c8d0] }));                             // the playroom
  L.rect('HG', -282, -56, -262, -22, hall({ seed: 209, floor: 'tileCheck', surface: 'tile', floorTexel: 2 }));
  L.rect('HC', -300, -56, -282, -22, hall({ seed: 210, floor: 'concrete', surface: 'concrete', wall: ['concrete', 0x8a9088] }));
  L.rect('A1', -267.4, -66.8, -264.6, -56, corr({ seed: 211 }));
  L.rect('A2', -264.6, -66.8, -257.2, -64, corr({ seed: 212 }));
  L.rect('A3', -260, -80.8, -257.2, -66.8, corr({ seed: 213 }));
  L.rect('A4', -267.4, -80.8, -260, -78, corr({ seed: 214 }));
  L.rect('A5', -267.4, -88, -264.6, -80.8, corr({ seed: 215 }));
  L.rect('B1', -297.4, -64, -294.6, -56, corr({ seed: 216 }));
  L.rect('B2', -304, -64, -297.4, -61.2, corr({ seed: 217 }));
  L.rect('B3', -306.8, -78, -304, -61.2, corr({ seed: 218 }));
  L.rect('B4', -306.8, -80.8, -294.6, -78, corr({ seed: 219 }));
  L.rect('B5', -297.4, -88, -294.6, -80.8, corr({ seed: 220 }));
  L.rect('KC', -300, -104, -262, -88, hall({ seed: 221, h: 3.6, floor: 'tileCheck', surface: 'tile', density: 1.2, patches: 3 }));
  L.rect('EX', -262, -97.4, -257, -94.6, corr({ seed: 222, floor: 'metalDark', surface: 'metal', wall: ['concreteDark', 0x7a8078] }));

  // ---------------- links ----------------
  L.door('K1', null, { edge: 'e', at: -39.0, w: 1.0, door: false, frame: false });   // the archive's west door (the archive builds it)
  L.open('K1', 'K2'); L.open('K2', 'K3'); L.open('K3', 'K4'); L.open('K4', 'K5');
  L.door('K2', null, { edge: 'n', at: -241.4, door: { metal: true, tint: 0x7a807a, locked: true, onLockedUse: () => G.sub('Заперто.', null, 2) }, sign: ['MAINTENANCE'] });
  const homeDoor = { mat: 'woodDark', tint: 0xb8a070 };
  L.door('K1', 'R1', { at: -236.0, name: 'r1', door: { ...homeDoor }, filler: 'closed' });
  L.door('K3', 'R2', { at: -247.5, name: 'r2', door: { ...homeDoor, hinge: -1 }, filler: 'closed' });
  L.door('K4', 'R3', { at: -42.6, name: 'r3', door: { ...homeDoor }, filler: 'closed' });
  L.open('K5', 'HG', { at: -35.4, w: 2.4, h: 2.5 });
  L.open('HG', 'HC', { at: -39, w: 10, y: 0.9, h: 2.9 });     // the observation glass (the pane is added below)
  L.open('HG', 'HC', { at: -48.6, w: 1.3, h: 2.3 });          // chamber access
  L.open('HG', 'A1', { at: -266, w: 1.4, h: 2.4 });
  const heavy = (o = {}) => ({ metal: true, tint: 0x8a9088, ...o });
  L.door('A1', 'A2', { at: -65.4, w: 1.2, name: 'a1', door: heavy() }); L.open('A2', 'A3');
  L.door('A3', 'A4', { at: -79.4, w: 1.2, name: 'a2', door: heavy({ hinge: -1 }) }); L.open('A4', 'A5');
  L.open('A5', 'KC', { at: -266, w: 1.4, h: 2.4 });
  L.open('HC', 'B1', { at: -296, w: 1.4, h: 2.4 });
  L.door('B1', 'B2', { at: -62.6, w: 1.2, name: 'b1', door: heavy() }); L.open('B2', 'B3');
  L.door('B3', 'B4', { at: -305.4, w: 1.2, name: 'b2', door: heavy({ hinge: -1 }) }); L.open('B4', 'B5');
  L.open('B5', 'KC', { at: -296, w: 1.4, h: 2.4 });
  L.door('KC', 'EX', { at: -96, w: 1.2, name: 'exit', door: { metal: true, tint: 0x70786e, locked: true, onLockedUse: () => G.sub('Аварийный выход заблокирован. Нужно подтвердить на панели.', null, 3) }, sign: ['EMERGENCY EXIT'], signBg: '#20a040', signFg: '#ffffff' });
  yield* L.buildSteps();

  // ---------------- lights ----------------
  const fix = (id, x, z, o = {}) => { const r = L.by[id]; return a.fixture(x, z, { y: o.y ?? r.y + r.h - 0.056, dir: o.dir ?? 'x', intensity: o.i ?? 2.4, range: o.range ?? 9, flicker: o.f ?? 'none', len: o.len ?? 1.0, on: o.on, color: o.color ?? 0xe0e8d8, glowColor: o.glow }); };
  a.props.cLamps = [fix('K1', -236, -39, { f: 'slow' }), fix('K2', -241.4, -44.5, { dir: 'z', f: 'bad' }), fix('K2', -241.4, -52.5, { dir: 'z', f: 'dying' }), fix('K3', -247.4, -48.6), fix('K4', -253.4, -41, { dir: 'z', f: 'bad' }), fix('K4', -253.4, -49.5, { dir: 'z', on: false }), fix('K5', -258.4, -35.4, { f: 'slow' })];
  a.props.cLamps[5].setOn(false);
  const roomLamp = (id) => { const r = L.by[id]; return a.lamp((r.x0 + r.x1) / 2, 2.3, (r.z0 + r.z1) / 2, { color: 0xffd8a0, intensity: 2.4, range: 7 }); };
  a.props.homeLamps = [roomLamp('R1'), roomLamp('R2'), roomLamp('R3')];
  for (const [x, z] of [[-272, -50], [-272, -39], [-272, -28]]) a.props['gl' + z] = a.fixture(x, z, { dir: 'x', len: 1.4, y: 4.6, flicker: z === -39 ? 'bad' : 'none', intensity: 8, range: 24, color: 0xe0ecea });
  a.props.hallLamps = [a.props['gl-50'], a.props['gl-39'], a.props['gl-28']];
  const route = (name, list) => (a.props[name] = { lamps: list.map(([id, x, z, dir, f]) => fix(id, x, z, { dir, f, i: 2.4, color: 0xe8c8b0 })) });
  route('routeA', [['A1', -266, -61, 'z', 'bad'], ['A2', -261, -65.4, 'x', 'none'], ['A3', -258.6, -73, 'z', 'dying'], ['A4', -263.6, -79.4, 'x', 'slow'], ['A5', -266, -85, 'z', 'none']]);
  route('routeB', [['B1', -296, -60, 'z', 'none'], ['B2', -300.7, -62.6, 'x', 'bad'], ['B3', -305.4, -70, 'z', 'none'], ['B4', -300.7, -79.4, 'x', 'dying'], ['B5', -296, -85, 'z', 'slow']]);
  a.props.routeA.doors = [L.named.a1.doorObj, L.named.a2.doorObj]; a.props.routeB.doors = [L.named.b1.doorObj, L.named.b2.doorObj];
  a.props.routeA.cx = -266; a.props.routeB.cx = -296;
  [[-294, -96], [-281, -96], [-268, -96]].forEach(([x, z], i) => fix('KC', x, z, { len: 1.4, f: i === 1 ? 'bad' : 'none', i: 3.0, range: 14, color: 0xe8c8b0 }));
  fix('EX', -259.5, -96, { i: 1.6, range: 6, color: 0x80ff90, glow: 0xa0ffb0, f: 'slow' });

  // ---------------- the observation glass, its cracks ----------------
  { const gm = new THREE.Mesh(new THREE.BoxGeometry(0.12, 2.9, 10), new THREE.MeshBasicMaterial({ map: glassTex(), color: 0xb0c8c4, transparent: true, opacity: 0.5, depthWrite: false })); gm.position.set(-282, 2.35, -39); gm.renderOrder = 3; a.group.add(gm); a.props.glass = gm; a.props.glassCol = a.addCol(-282.1, 0.9, -44, -281.9, 3.8, -34, { occ: 0.4, view: false, tag: 'glass' });
    for (const [y, h] of [[0.9 - 0.02, 0.04], [3.8 + 0.02, 0.04]]) a.box(-282, y, -39, L.T + 0.06, h, 10.1, ['metalDark', 0x5a6058], { cast: false, jit: false });
    for (const z of [-44.025, -33.975]) a.box(-282, 2.35, z, L.T + 0.06, 2.9, 0.05, ['metalDark', 0x5a6058], { cast: false, jit: false });
    const cv = document.createElement('canvas'); cv.width = 256; cv.height = 76; cv.getContext('2d', { willReadFrequently: true }); const ct = new THREE.CanvasTexture(cv); ct.magFilter = THREE.NearestFilter; ct.colorSpace = THREE.SRGBColorSpace;
    const cm = new THREE.Mesh(new THREE.PlaneGeometry(10, 2.9), new THREE.MeshBasicMaterial({ map: ct, transparent: true, depthWrite: false, fog: false })); cm.position.set(-281.9, 2.35, -39); cm.rotation.y = PI / 2; cm.renderOrder = 4; cm.visible = false; a.group.add(cm); a.props.crack = { mesh: cm, cv, tex: ct }; }

  // ---------------- furniture ----------------
  const K = placer(G, a);
  for (const fn of [fCorridor, fHome, fGallery, fChamber, fRoutes, fControl]) { fn(G, a, K, L); yield; }
  yield* K.doneSteps(); yield* L.dressSteps();
  furnishHall(G, a); yield;

  // ---------------- the morph: the corridor becomes the hallway of his childhood home, segment by segment ----------------
  a.props.morph = [];
  for (const [id, a0, a1] of [['K1', -240, -232], ['K2', -44, -37.6], ['K2', -55, -44], ['K3', -252, -242.8], ['K4', -53, -43.5], ['K4', -43.5, -34], ['K5', -262, -254.8]]) a.props.morph.push(morphSeg(a, L, id, a0, a1, a.props.morph.length));
  a.props.rooms = [['r1', 'R1'], ['r2', 'R2'], ['r3', 'R3']].map(([n, id]) => { const lk = L.named[n]; return { link: lk, door: lk.doorObj, cover: morphCover(a, L, lk, a.props.morph), figures: a.props.figures[id], revealed: false, trig: a.W(lk.g.along === 'x' ? lk.at : lk.g.fixed, 1.2, lk.g.along === 'x' ? lk.g.fixed : lk.at), id }; });
  a.props.reveal = (r) => { r.revealed = true; r.link.setClosed(false); r.cover.visible = false; r.figures.forEach((f) => { f.visible = true; }); };

  // ---------------- the Echo's map of the place (chase) ----------------
  a.nodes = { H: [-272, -39], G1: [-272, -30], G2: [-272, -47], G3: [-269, -26], GE: [-264.6, -35.4], C0: [-258.4, -35.4], C1: [-253.4, -40],
    HA: [-266, -53], A1: [-266, -61], AJ: [-266, -65.4], AK: [-258.6, -65.4], A2: [-258.6, -74], AL: [-258.6, -79.4], A3: [-266, -79.4], A4: [-266, -85], CA: [-266, -91.5],
    WD: [-282, -48.6], WC: [-288, -48.6], WM: [-288, -39], W1: [-285, -39], W2: [-284, -30], WB: [-296, -52],
    B1: [-296, -59.5], BJ: [-296, -62.6], BK: [-305.4, -62.6], B2: [-305.4, -70], BL: [-305.4, -79.4], B3: [-296, -79.4], B4: [-296, -85], CB: [-296, -91.5], CR: [-281, -96] };
  a.edges = [['H', 'G1'], ['H', 'G2'], ['G1', 'G3'], ['H', 'GE'], ['GE', 'C0'], ['C0', 'C1'], ['G2', 'HA'], ['HA', 'A1'], ['A1', 'AJ'], ['AJ', 'AK'], ['AK', 'A2'], ['A2', 'AL'], ['AL', 'A3'], ['A3', 'A4'], ['A4', 'CA'], ['CA', 'CR'],
    ['G2', 'WD'], ['WD', 'WC'], ['WC', 'WM'], ['WM', 'W1'], ['WM', 'W2'], ['WC', 'WB'], ['WB', 'B1'], ['B1', 'BJ'], ['BJ', 'BK'], ['BK', 'B2'], ['B2', 'BL'], ['BL', 'B3'], ['B3', 'B4'], ['B4', 'CB'], ['CB', 'CR']];
  a.glassEdges = [['H', 'W1'], ['G1', 'W2']];
  a.spawn('corridor', -233.2, 0, -39, PI / 2); a.spawn('hall', -264.4, 0, -35.4, PI / 2); a.spawn('control', -281, 0, -92, PI);
  a.props.galleryDoorPt = a.W(-262, 1.4, -35.4); a.props.exitPt = a.W(-259.5, 1.2, -96);

  // ---------------- zones ----------------
  const amb = (o) => ({ roomtone: { vol: 0.2 }, ...o });
  for (const r of L.R) {
    const id = r.id, k = id[0];
    const z = k === 'K' ? { name: 'hall-corridor', reverb: 'corridor', wet: 0.6, amb: amb({ drone: { vol: 0.12 } }), priority: 1 }
      : k === 'R' ? { name: 'hall-home', reverb: 'small', wet: 0.35, amb: { roomtone: { vol: 0.12 }, clockTick: { vol: 0.05 } }, priority: 3, mood: HOME_MOOD }
      : id === 'HG' ? { name: 'hall-gallery', reverb: 'lab', wet: 0.7, amb: amb({ machine: { vol: 0.14, lp: 900 }, hum: { vol: 0.12 } }), priority: 4 }
      : id === 'HC' ? { name: 'hall-chamber', reverb: 'lab', wet: 0.8, amb: amb({ machine: { vol: 0.25, lp: 1200 }, hum: { vol: 0.18 } }), priority: 4 }
      : k === 'A' || k === 'B' ? { name: 'hall-route' + k, reverb: 'corridor', wet: 0.6, amb: amb({ machine: { vol: 0.1, lp: 700 } }), priority: 2 }
      : id === 'KC' ? { name: 'hall-control', reverb: 'lab', wet: 0.6, amb: amb({ hum: { vol: 0.15 }, machine: { vol: 0.1, lp: 800 } }), priority: 4 }
      : { name: 'hall-exit', reverb: 'corridor', wet: 0.5, amb: amb({ wind: { vol: 0.06 } }), priority: 3 };
    a.zone([r.x0, r.y - 3, r.z0], [r.x1, r.y + r.h + 1.2, r.z1], { mood: HALL_MOOD, ...z });
  }
  yield* a.bakeSteps();
  return a;
}

// ======================= helpers =======================
const B = (g, w, h, d, x, y, z, m, o = {}) => { const q = new THREE.Mesh(boxGeo(w, h, d, o.texel ?? 1), typeof m === 'string' ? mat(m) : Array.isArray(m) ? mat(m[0], { color: m[1] }) : m); q.position.set(x, y, z); if (o.ry) q.rotation.y = o.ry; if (o.rx) q.rotation.x = o.rx; if (o.rz) q.rotation.z = o.rz; q.castShadow = o.cast !== false; q.receiveShadow = true; g.add(q); return q; };
const sign = (lines, w = 0.8, h = 0.26, bg = '#c8c0a0', fg) => P.signPlate(lines, w, h, { bg, fg, size: 15, pw: 256 });

// wallpaper, wainscot, wooden floor and plaster ceiling laid over the corridor between a0 and a1 along its long axis
function morphSeg(a, L, id, a0, a1, i) {
  const r = L.by[id], T = L.T, g = new THREE.Group(); g.visible = false; a.group.add(g);
  const longX = r.x1 - r.x0 >= r.z1 - r.z0, wp = mat('wallpaper', { color: i % 2 ? 0xc8ac78 : 0xd4bc8c }), wd = mat('woodDark', { color: 0xa88a60 });
  const slab = (ge, s0, s1, yb, yt, off, t, m) => { const n = ge.fixed + ge.dir * off, q = ge.along === 'x' ? [s1 - s0, yt - yb, t] : [t, yt - yb, s1 - s0], mm = new THREE.Mesh(boxGeo(q[0], q[1], q[2], 1.6), m); if (ge.along === 'x') mm.position.set((s0 + s1) / 2, (yb + yt) / 2, n); else mm.position.set(n, (yb + yt) / 2, (s0 + s1) / 2); mm.receiveShadow = true; g.add(mm); return mm; };
  for (const e of ['n', 's', 'w', 'e']) {
    const ge = L.edgeOf(r, e), c = L._corners(r, e, ge), alongLong = (ge.along === 'x') === longX;
    let lo = c.lo, hi = c.hi;
    if (alongLong) { lo = Math.max(lo, a0); hi = Math.min(hi, a1); if (hi - lo < 0.05) continue; } else if (ge.fixed < a0 - 0.01 || ge.fixed > a1 + 0.01) continue;
    const framed = r.holes[e].filter((Lk) => Lk.kind === 'door' && Lk.frame !== false);
    for (let [s0, s1, yb, yt] of L._pieces(r, e, lo, hi)) {
      if (framed.some((Lk) => Math.abs(Lk.hi - s0) < 0.01)) s0 += 0.071; if (framed.some((Lk) => Math.abs(Lk.lo - s1) < 0.01)) s1 -= 0.071; // frames reach 4 mm into the opening now
      if (framed.some((Lk) => Math.abs(Lk.y1 - yb) < 0.01 && s0 >= Lk.lo - 0.01 && s1 <= Lk.hi + 0.01)) { s0 -= 0.071; s1 += 0.071; yb += 0.071; }
      if (s1 - s0 < 0.03 || yt - yb < 0.03) continue;
      slab(ge, s0, s1, yb, yt, T / 2 + 0.022, 0.02, wp);
      if (yb <= r.y + 0.01) slab(ge, s0, s1, r.y, Math.min(yt, r.y + 0.9), T / 2 + 0.044, 0.02, wd);
    }
  }
  // floor and ceiling (the floor overlay is 18 mm high: walking is unaffected)
  const sx0 = longX ? Math.max(a0, r.x0) : r.x0, sx1 = longX ? Math.min(a1, r.x1) : r.x1, sz0 = longX ? r.z0 : Math.max(a0, r.z0), sz1 = longX ? r.z1 : Math.min(a1, r.z1); // under the walls too: the junction strips are covered
  const fl = new THREE.Mesh(boxGeo(sx1 - sx0, 0.012, sz1 - sz0, 2), mat('floorWood', { color: 0xc8a878 })); fl.position.set((sx0 + sx1) / 2, r.y + 0.012, (sz0 + sz1) / 2); fl.receiveShadow = true; g.add(fl);
  const cl = new THREE.Mesh(boxGeo(sx1 - sx0, 0.012, sz1 - sz0, 2), mat('plaster', { color: 0xe0d0b0 })); cl.position.set((sx0 + sx1) / 2, r.y + r.h - 0.012, (sz0 + sz1) / 2); g.add(cl);
  // two of his photos on every other segment, on the longest plain wall
  if (i % 2 === 1) { const e = longX ? 'n' : 'w', ge = L.edgeOf(r, e); const pcs = L._pieces(r, e, Math.max(L._corners(r, e, ge).lo, longX ? a0 : a0), Math.min(L._corners(r, e, ge).hi, a1)).filter(([s0, s1, yb]) => yb <= r.y + 0.01 && s1 - s0 > 2.4);
    if (pcs.length) { const [s0, s1] = pcs[0]; for (const k of [0.33, 0.67]) { const ph = P.photoMesh('child'); ph.scale.setScalar(2.6); ph.rotation.order = 'YXZ'; const n = ge.fixed + ge.dir * (L.T / 2 + 0.032 + 0.004), s = s0 + (s1 - s0) * k; if (ge.along === 'x') { ph.position.set(s, 1.55, n); ph.rotation.set(PI / 2, ge.dir > 0 ? 0 : PI, 0); } else { ph.position.set(n, 1.55, s); ph.rotation.set(PI / 2, ge.dir > 0 ? PI / 2 : -PI / 2, 0); } g.add(ph); } } }
  const cx = longX ? (sx0 + sx1) / 2 : (r.x0 + r.x1) / 2, cz = longX ? (r.z0 + r.z1) / 2 : (sz0 + sz1) / 2;
  return { g, id, a0, a1, c: a.W(cx, 1.4, cz), get visible() { return g.visible; }, set visible(v) { g.visible = v; } };
}
// the wallpaper patch over a closed (filled) doorway of a home room: it goes when the door appears
function morphCover(a, L, Lk, segs) {
  const T = L.T, ge = Lk.g, r = Lk.A, g = new THREE.Group(); const seg = segs.find((q) => q.id === r.id && Lk.at >= q.a0 - 0.01 && Lk.at <= q.a1 + 0.01); (seg ? seg.g : a.group).add(g);
  const s0 = Lk.lo - 0.075, s1 = Lk.hi + 0.075, yt = Lk.y1 + 0.075;
  for (const [yb, y1, off, m] of [[r.y, yt, T / 2 + 0.022, mat('wallpaper', { color: 0xd0b488 })], [r.y, r.y + 0.9, T / 2 + 0.044, mat('woodDark', { color: 0xa88a60 })]]) {
    const n = ge.fixed + ge.dir * off, q = ge.along === 'x' ? [s1 - s0, y1 - yb, 0.02] : [0.02, y1 - yb, s1 - s0], mm = new THREE.Mesh(boxGeo(q[0], q[1], q[2], 1.6), m);
    if (ge.along === 'x') mm.position.set((s0 + s1) / 2, (yb + y1) / 2, n); else mm.position.set(n, (yb + y1) / 2, (s0 + s1) / 2); g.add(mm);
  }
  return g;
}
function sofa(w = 1.8, color = 0x6a5a48) { // front +z
  const g = new THREE.Group(), m = ['fabric', color];
  B(g, w, 0.42, 0.85, 0, 0.21, 0, m); B(g, w - 0.36, 0.45, 0.2, 0, 0.645, -0.325, m); for (const s of [-1, 1]) B(g, 0.18, 0.22, 0.84, s * (w / 2 - 0.09), 0.53, 0.005, m); // back between the arms: no shared faces
  for (const s of [-1, 1]) B(g, w / 2 - 0.2, 0.1, 0.6, s * (w / 4 - 0.04), 0.47, 0.08, ['fabric', color + 0x0a0a0a], { cast: false });
  return g;
}
function kitchenRun(w = 3.0, seed = 5) { // base units: a drawer over a cupboard each, worktop, a sink; front +z, depth 0.58
  const g = new THREE.Group(), n = Math.round(w / 0.75), uw = w / n, D = 0.58, m = ['wood', 0xc8b898], dk = ['woodDark', 0x6a5a48]; let s = seed * 7919 + 3; const r = () => ((s = (s * 16807) % 2147483647) / 2147483647);
  B(g, w - 0.036, 0.75, 0.012, 0, 0.11 + 0.375, -D / 2 + 0.006, dk); for (const sx of [-1, 1]) B(g, 0.018, 0.86, D, sx * (w / 2 - 0.009), 0.43, 0, m);
  B(g, w - 0.036, 0.1, D - 0.06, 0, 0.05, -0.03, dk); B(g, w - 0.036, 0.018, D - 0.012, 0, 0.119, 0.006, m);
  for (let k = 1; k < n; k++) B(g, 0.018, 0.75, D - 0.012, -w / 2 + k * uw, 0.11 + 0.375, 0.006, m);
  B(g, w - 0.036, 0.018, D - 0.012, 0, 0.69, 0.006, m);
  B(g, w + 0.04, 0.04, D + 0.04, 0, 0.88, 0.01, ['plastic', 0xd8d0c0]); g.userData.top = 0.9;
  for (let k = 0; k < n; k++) {
    const x0 = -w / 2 + k * uw, xc = x0 + uw / 2, iw = uw - 0.018 - (k === 0 || k === n - 1 ? 0.009 : 0);
    const dr = P.drawerBox(uw - 0.026, 0.15, D - 0.07, m, dk); dr.position.set(xc, 0.785, D / 2); g.add(dr);
    for (let q = 0; q < 3; q++) B(dr, 0.02, 0.012, 0.2, -0.12 + q * 0.05 + r() * 0.02, dr.userData.floor + 0.0065, -0.2, ['metal', 0xb8bcb4], { cast: false, ry: (r() - 0.5) * 0.3 });
    B(g, iw - 0.01, 0.015, D - 0.06, xc, 0.4, -0.02, dk, { cast: false });
    for (const [yb, top] of [[0.128, 0.3925], [0.4075, 0.681]]) { let x = xc - iw / 2 + 0.05; while (x < xc + iw / 2 - 0.25) { const k2 = r(); if (k2 < 0.4) { const rr = 0.06 + r() * 0.03, hh = Math.min(0.14, top - yb - 0.03); P.CYL(g, rr, rr * 0.9, hh, x + rr, yb + hh / 2 + 0.001, -0.05, ['metal', 0x9a9a94], 9, { cast: false }); x += 2 * rr + 0.03; } else if (k2 < 0.75) { for (let p2 = 0; p2 < 4; p2++) P.CYL(g, 0.1, 0.09, 0.016, x + 0.1, yb + 0.009 + p2 * 0.017, -0.06, flat(0xe8e4d8), 10, { cast: false }); x += 0.23; } else x += 0.12; } }
    const side = k % 2 ? -1 : 1; leaf(g, side, side > 0 ? x0 + 0.003 : x0 + uw - 0.003, 0.13, D / 2, uw - 0.006, 0.54, 0.02, m, { handleY: 0.48, handleMat: ['metal', 0xc8b070] });
  }
  // the sink: a steel basin standing in the worktop of the last unit, a tap
  const sx = w / 2 - uw / 2; for (const [bw, bd, bx, bz] of [[0.52, 0.02, 0, -0.19], [0.52, 0.02, 0, 0.19], [0.02, 0.36, -0.25, 0], [0.02, 0.36, 0.25, 0]]) B(g, bw, 0.12, bd, sx + bx, 0.96, 0.02 + bz, ['metal', 0xb0b4b0], { cast: false });
  B(g, 0.48, 0.008, 0.36, sx, 0.904, 0.02, ['metalDark', 0x8a8e8a], { cast: false }); P.CYL(g, 0.014, 0.014, 0.24, sx, 1.02, -0.22, 'metal', 6, { cast: false }); B(g, 0.025, 0.025, 0.14, sx, 1.13, -0.16, 'metal', { cast: false });
  return g;
}
function fridge() { return F.cupboard(0.7, 1.7, 0.65, { color: 0xe0dcd0, mat: 'plastic', fill: 'food', single: true, vents: false, seed: 9 }); }
function floorLamp() { const g = new THREE.Group(); B(g, 0.3, 0.03, 0.3, 0, 0.015, 0, 'metalDark'); const p = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 1.45, 5), mat('metalDark')); p.position.y = 0.75; g.add(p); const s = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.24, 0.26, 8, 1, true), mat('fabric', { color: 0xe8d8b0, side: THREE.DoubleSide })); s.position.y = 1.55; g.add(s); return g; }
function rubblePile(w, d, seed = 1, n = 10) { // broken concrete lying on the floor (each chunk rests on the floor or on the chunks under it)
  const g = new THREE.Group(); let s = seed * 7919 + 3; const r = () => ((s = (s * 16807) % 2147483647) / 2147483647);
  for (let i = 0; i < n; i++) { const sx = 0.35 + r() * 0.6, sy = 0.25 + r() * 0.45, sz = 0.35 + r() * 0.5, lay = i < n * 0.6 ? 0 : 1; const b = new THREE.Mesh(boxGeo(sx, sy, sz, 1.4), mat('concrete', { color: 0x9a9a92 })); b.position.set((r() - 0.5) * (w - sx), lay ? 0.3 + sy / 2 : sy / 2 + 0.002, (r() - 0.5) * (d - sz)); b.rotation.set(lay ? (r() - 0.5) * 0.5 : 0, r() * 3, lay ? (r() - 0.5) * 0.5 : 0); b.castShadow = true; b.receiveShadow = true; g.add(b); }
  return g;
}
// the pane: nearly clear, with a few slanting reflections (unlit, so a lamp close to it never washes out the view)
function glassTex() { const c = document.createElement('canvas'); c.width = 256; c.height = 76; const g = c.getContext('2d'); g.fillStyle = 'rgba(255,255,255,0.05)'; g.fillRect(0, 0, 256, 76); for (const [x, w, a] of [[30, 16, 0.07], [54, 5, 0.09], [150, 24, 0.05], [186, 6, 0.08], [226, 12, 0.05]]) { g.fillStyle = `rgba(255,255,255,${a})`; g.beginPath(); g.moveTo(x, 0); g.lineTo(x + w, 0); g.lineTo(x + w - 34, 76); g.lineTo(x - 34, 76); g.fill(); } const t = new THREE.CanvasTexture(c); t.magFilter = THREE.NearestFilter; t.colorSpace = THREE.SRGBColorSpace; return t; }
// people who stand quite still (they never breathe or blink; Scene 14 turns them toward the player while nobody looks)
function figure(a, id, x, z, ry) { const f = makeFigure(id, { still: true }); f.position.set(x, 0, z); f.rotation.y = ry; f.visible = false; a.add(f); return f; }

// ======================= the corridor =======================
function fCorridor(G, a, K, L) {
  // speakers along the corridor (Scene 14 plays the fragments through them)
  const sp = [['K1', 'n', -237.5], ['K3', 's', -249.0], ['K4', 'w', -45.0], ['K5', 'n', -259.6]].map(([id, e, s]) => { const b = P.speakerBox(); K.wall(id, e, s, 2.3, b); b.updateMatrixWorld(true); return b.getWorldPosition(new THREE.Vector3()); });
  a.props.cSpeakers = sp;
  K.wall('K1', 'n', -233.6, 1.85, sign(['LEVEL 5', '← CENTRAL HALL'], 0.7, 0.26));
  K.wall('K4', 'w', -38.0, 1.85, sign(['OBSERVATION', 'GALLERY  ↓'], 0.7, 0.26));
  K.wall('K2', 'w', -42.0, 1.85, sign(['NO ENTRY', 'WITHOUT EAR PROTECTION'], 0.8, 0.26, '#2a60a8', '#ffffff'));
  // a collapsed dead end at the north end of K4, a fallen ceiling panel, cartons, a bin
  { const rp = rubblePile(2.4, 1.6, 31, 12); K.put(rp, -253.4, -52.0); K.col(-253.4, -52.0, 2.6, 1.6, 1.0, 0, 0.6); }
  K.put(F.fallenTile(2.8, 32), -253.2, -50.3, 0.5);
  K.against('K2', 'w', -53.6, P.boxStack(3, { seed: 33 })); K.against('K3', 'n', -244.2, F.trashBin(true, 34));
  K.against('K5', 's', -256.4, P.boxStack(2, { seed: 35 }));
  const pm = mat('paper'); K.scraps(-239.6, -40.1, -232.4, -37.9, 5, 36, pm); K.scraps(-252.2, -49.7, -243.2, -47.5, 5, 37, pm); K.scraps(-254.5, -46, -252.3, -34.3, 5, 38, pm); K.scraps(-261.6, -36.5, -255.2, -34.3, 4, 39, pm);
  // pipes along the ceiling of the long legs
  for (const [x, z, len, ax] of [[-240.4, -46.3, 17.0, 'z'], [-254.4, -43.5, 18.6, 'z']]) { const pp = P.pipe(len, ax, 0.05); pp.position.set(x, 2.55, z); K.fx.add(pp); }
}
// ======================= the rooms of his home (hidden until Scene 14) =======================
function fHome(G, a, K, L) {
  const T2 = L.T / 2 + L.DT + 0.004; a.props.figures = {};
  // R1 the living room: a sofa facing the TV, a coffee table, a floor lamp, pictures. Two of them stand there, quite still.
  K.against('R1', 'w', -34.3, sofa(1.9)); const tvc = P.table(1.1, 0.45, 0.5, ['woodDark', 0x6a5038]); K.against('R1', 'e', -34.3, tvc); const tvx = -233 - T2 - 0.225;
  { const tv = P.tvSet(); P.restOn(K.fx, tv, tvx, tvc.userData.top, -34.3, -PI / 2); }
  K.solid(P.table(1.0, 0.5, 0.42, ['woodDark', 0x7a5a40]), -236.4, -34.3, PI / 2, 0.2); K.on(F.paperPile(1, 41), -236.4, 0.445, -34.1, 0.3);
  K.against('R1', 's', -235.2, F.armchair(0x5a6a48)); K.solid(floorLamp(), -239.4, -31.6, 0, 0.2);
  K.wall('R1', 's', -237.6, 1.6, F.framedPicture(0.6, 0.45, 1)); K.wall('R1', 'e', -32.2, 1.7, F.framedPicture(0.45, 0.36, 0));
  { const rug = new THREE.Mesh(boxGeo(2.2, 0.01, 1.6, 1), mat('carpet', { color: 0x8a5a48 })); rug.position.set(-236.4, 0.006, -34.3); rug.receiveShadow = true; K.fx.add(rug); }
  a.props.figures.R1 = [figure(a, 'scientist', -237.8, -32.6, 2.6), figure(a, 'guard', -234.6, -36.0, -0.5)];
  // R2 the kitchen: worktop and sink along the north wall, the fridge, a table laid for two; one of them by the sink
  K.against('R2', 'n', -248.6, kitchenRun(3.0)); K.against('R2', 'n', -245.2, fridge()); K.against('R2', 'w', -52.6, F.metalCabinet(0.8, 1.9, 0.45, 0xd8d0c0));
  { const t = P.table(1.2, 0.8, 0.76, ['wood', 0xb89870]); K.solid(t, -247.3, -52.6, 0, 0.2); for (const [dx, ry] of [[-0.85, PI / 2], [0.85, -PI / 2]]) K.solid(P.chair({}), -247.3 + dx, -52.6, ry, 0.2);
    for (const dx of [-0.3, 0.3]) { const pl = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.09, 0.015, 10), flat(0xe8e4d8)); P.restOn(K.fx, pl, -247.3 + dx, t.userData.top, -52.6, 0); } }
  K.wall('R2', 'e', -53.0, 2.0, P.wallClock('23:47'));
  a.props.figures.R2 = [figure(a, 'director', -249.4, -54.9, PI)];
  // R3 the playroom: low shelves of toys, a small table and two small chairs; a child stands in the corner
  K.against('R3', 'e', -43.6, P.shelf(1.2, 1.0, 0.35, 2, { kind: 'empty', mat: ['wood', 0xc89868] }));
  for (const [k, x, z, ry] of [['blocks', -249.0, -42.0, 0.4], ['bear', -248.2, -43.4, 1.1], ['train', -250.0, -43.0, 0.2]]) K.on(P.toy(k), x, 0, z, ry);
  { const t = P.table(0.8, 0.6, 0.5, ['wood', 0xd8b070]); K.solid(t, -248.6, -40.8, 0.1, 0.2); K.on(P.toy('blocks'), -248.6, t.userData.top, -40.8, 0.7); for (const dz of [-0.55, 0.55]) { const c = P.chair({}); c.scale.setScalar(0.65); K.solid(c, -248.6, -40.8 + dz, dz > 0 ? PI : 0, 0.2); } }
  K.wall('R3', 'n', -248.7, 1.6, F.framedPicture(0.5, 0.38, 2));
  a.props.figures.R3 = [figure(a, 'little-daniel', -251.2, -45.0, 0.6)];
}
// ======================= the observation gallery =======================
function fGallery(G, a, K, L) {
  const dk = P.desk(2.6, 0.9, { drawers: false }); K.solid(dk, -268.2, -30, PI / 2, 0.4);
  K.solid(P.officeChair({}), -266.9, -30, -PI / 2, 0.2);
  const mons = []; for (const dz of [-1.05, -0.25, 0.55]) { const m = P.crtMonitor({ s: 1.2 }); P.restOn(a.group, m, -268.4, 0.765, -30 + dz, PI / 2); mons.push(m); } a.props.monitors = mons;
  G.itemsSys.pickup(a, 'truth_protocol', placeItem(G, a, 'truth_protocol', -267.98, 0.765, -28.95, 0.6), { examine: true });
  const t2 = P.table(1.8, 0.8, 0.8, ['metal', 0xa8b0a8]); K.solid(t2, -268, -48, 0, 0.4);
  const rc = P.recorderMesh(); P.restOn(a.group, rc, -268.5, t2.userData.top, -48, 0); a.props.rcMesh = rc; a.props.rcPos = rc.getWorldPosition(new THREE.Vector3()).add(new THREE.Vector3(0, 0.08, 0));
  const sp = P.speakerBox(); sp.scale.setScalar(1.6); K.wall('HG', 'w', -39, 4.3, sp); sp.updateMatrixWorld(true); a.props.speaker = sp; a.props.speakerPos = sp.getWorldPosition(new THREE.Vector3());
  K.wall('HG', 'e', -38.6, 3.1, sign(['OBSERVATION GALLERY', 'LEVEL 5 — CENTRAL HALL'], 1.2, 0.3, '#c0c8b8'));
  K.wall('HG', 'w', -48.6, 2.75, sign(['CHAMBER ACCESS', 'AUTHORIZED ONLY'], 1.1, 0.28, '#c8b030', '#201800'));
  for (let i = 0; i < 3; i++) K.solid(P.chair({}), -274 + i * 1.3, -34 + i * 0.4, 1 + i, 0.2);
  K.against('HG', 'n', -263.4, P.boxStack(3, { seed: 51 }));
  const pp = P.pipe(33.6, 'z', 0.09); pp.position.set(-262.4, 3.6, -39); K.fx.add(pp);
  // lockers, things to throw
  a.props.lockers = [addLocker(a, { x: -266.4, z: -22 - L.T / 2 - 0.004 - 0.256, ry: PI, hide: true, id: 'locker-H', color: 0x707a70 })];
}
// ======================= the reconstruction chamber =======================
function fChamber(G, a, K, L) {
  a.props.rings = []; const ringM = glow(0x70b8ff, 1);
  for (const [y, r] of [[0.9, 2.9], [2.0, 3.1], [3.1, 2.9]]) { const t = new THREE.Mesh(new THREE.TorusGeometry(r, 0.07, 6, 24), ringM); t.rotation.x = PI / 2; t.position.set(-292, y, -39); a.group.add(t); a.props.rings.push(t); }
  const pod = new THREE.Group(); pod.position.set(-292.5, 0, -39); a.group.add(pod); a.props.pod = pod;
  const pm = ['metalDark', 0x6a7068]; const add = (w, h, d, x, y, z, m = pm) => { const b = new THREE.Mesh(boxGeo(w, h, d, 1.5), mat(m[0], { color: m[1] })); b.position.set(x, y, z); b.castShadow = true; b.receiveShadow = true; pod.add(b); return b; };
  add(0.25, 3.2, 3.6, -1.7, 1.6, 0); add(3.2, 3.2, 0.25, 0, 1.6, -1.75); add(3.2, 3.2, 0.25, 0, 1.6, 1.75); add(3.8, 0.2, 3.8, 0, 3.3, 0); add(3.4, 0.2, 3.4, 0, 0.1, 0, ['metal', 0x8a9088]);
  add(1.2, 0.5, 0.7, -0.6, 0.45, 0, ['plastic', 0xc8d0d0]); add(0.3, 1.1, 0.5, -1.2, 0.75, 0, ['plastic', 0xd8d8d0]);
  a.addCol(-292.5 - 1.8, 0, -39 - 1.9, -292.5 - 1.6, 3.2, -39 + 1.9, { occ: 1 }); a.addCol(-292.5 - 1.7, 0, -39 - 1.9, -292.5 + 1.7, 3.2, -39 - 1.6, { occ: 1 }); a.addCol(-292.5 - 1.7, 0, -39 + 1.6, -292.5 + 1.7, 3.2, -39 + 1.9, { occ: 1 });
  a.props.podLamp = a.lamp(-292.2, 1.8, -39, { color: 0xa8d0ff, intensity: 9, range: 9, flicker: 'slow' });
  // the racks of the acoustic store along the west wall, the machines, the horns, the cables
  for (let i = 0; i < 7; i++) { const z = -54 + i * 2.4; const rk = new THREE.Group(); B(rk, 0.9, 2.3, 0.7, 0, 1.15, 0, ['metalDark', 0x70786e], { texel: 1.5 }); for (let k = 0; k < 6; k++) B(rk, 0.06, 0.04, 0.02, -0.2 + (k % 2) * 0.4, 0.6 + k * 0.28, 0.36, glow([0x30ff60, 0xff3020, 0xffc030][k % 3], 1), { cast: false }); K.against('HC', 'w', z, rk); }
  for (const [x, e] of [[-290, 'n'], [-285, 'n'], [-290, 's'], [-285, 's']]) { const m = new THREE.Group(); B(m, 2.2, 2.6, 1.4, 0, 1.3, 0, ['metalDark', 0x606860], { texel: 1.5 }); B(m, 1.6, 0.5, 0.02, 0, 1.6, 0.71, flat(0x2a2e2a), { cast: false }); K.against('HC', e, x, m); }
  for (const [x, z] of [[-297, -25], [-297, -53], [-285, -25.5], [-285, -52.5]]) { const h = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.8, 1.3, 8, 1, true), mat('metalDark', { color: 0x80887c, side: THREE.DoubleSide })); h.position.set(x, 6 - 0.66, z); a.group.add(h); }
  for (let i = 0; i < 5; i++) { const cb = P.pipe(9.5, 'x', 0.035, ['black', 0x222222]); cb.position.set(-293.2, 0.036 + i * 0.0021, -50 + i * 2.6); K.fx.add(cb); }
  for (const [x, z] of [[-288, -30], [-288, -48]]) a.fixture(x, z, { dir: 'x', len: 1.4, y: 4.6, flicker: 'bad', intensity: 7, range: 22, color: 0xd0e0f0 });
  a.props.chamberLamps = a.lamps.slice(-2); a.props.elizLamp = a.lamp(-285.5, 2.4, -39, { color: 0xe8f0f0, intensity: 7, range: 8 });
}
// ======================= routes A and B =======================
function fRoutes(G, a, K, L) {
  const T2 = L.T / 2 + 0.004 + 0.256;
  a.props.lockers.push(
    addLocker(a, { x: -262.0, z: -66.8 + T2, ry: 0, hide: true, id: 'locker-A1', color: 0x707a70 }),
    addLocker(a, { x: -263.2, z: -78 - T2, ry: PI, hide: true, id: 'locker-A2', color: 0x707a70 }),
    addLocker(a, { x: -300.6, z: -61.2 - T2, ry: PI, hide: true, id: 'locker-B1', color: 0x707a70 }));
  a.props.throwables = [];
  const throwable = (x, y, z, kind) => {
    const m = new THREE.Mesh(kind === 'can' ? new THREE.CylinderGeometry(0.04, 0.04, 0.12, 8) : boxGeo(0.1, 0.1, 0.1, 1), flat(kind === 'can' ? 0xb8b8a0 : 0x7a5a40)); m.position.set(x, y, z); a.group.add(m);
    const t = { mesh: m, kind, taken: false }; t.it = a.interact({ obj: m, radius: 0.7, hitbox: [0.3, 0.3, 0.3], label: () => (G.held ? 'Руки заняты' : kind === 'can' ? 'Взять банку (Q — бросить)' : 'Взять обломок (Q — бросить)'), can: () => !G.held && !t.taken, onUse: () => { t.taken = true; t.it.enabled = false; m.visible = false; G.held = t; G.hands.gesture('R', 'reach', 0.5); G.audio.play('click', { vol: 0.3 }); G.sub('Q — бросить предмет, чтобы отвлечь.', null, 3); } });
    a.props.throwables.push(t); return t;
  };
  throwable(-270, 0.061, -30.4, 'can'); throwable(-266.8, 0.051, -52.5, 'brick'); throwable(-261.0, 0.051, -64.5, 'brick'); throwable(-296.5, 0.061, -58, 'can'); throwable(-302.5, 0.051, -62.0, 'brick'); throwable(-283.5, 0.061, -50, 'can'); throwable(-258.2, 0.061, -70.5, 'can'); throwable(-305.9, 0.051, -74.5, 'brick');
  // rubble: one of the two routes has collapsed (Scene 17 picks which)
  a.props.rubble = [];
  for (const [name, x, z, w, d, seed] of [['A', -258.6, -74, 2.2, 2.0, 61], ['B', -305.4, -70, 2.2, 2.0, 62]]) {
    const g = rubblePile(w, d, seed, 11); g.visible = false; g.position.set(x, 0, z); a.group.add(g);
    const col = a.addCol(x - 1.4, 0, z - 1.2, x + 1.4, 2.8, z + 1.2, { occ: 1, tag: 'rubble' }); col.enabled = false; a.props.rubble.push({ name, g, col });
  }
  // junk along the walls only (the middle of each corridor is the chase line), signs that point both ways
  K.against('A2', 's', -259.0, F.crate(0.6, 71)); K.against('A4', 'n', -261.2, F.barrel(0x5a5e58));
  K.against('B2', 'n', -302.6, F.crate(0.6, 73)); K.against('B4', 's', -299.0, F.crate(0.55, 74)); K.against('B3', 'e', -66.0, P.boxStack(2, { seed: 75 }));
  K.wall('A1', 'e', -59.0, 1.85, sign(['CONTROL ROOM  →'], 0.7, 0.2)); K.wall('B1', 'w', -59.0, 1.85, sign(['CONTROL ROOM  ←'], 0.7, 0.2));
  K.wall('A3', 'w', -70.5, 1.5, F.wallBox ? F.wallBox(0.4, 0.5, 0.15) : sign(['PANEL 5-A'], 0.4, 0.2)); K.wall('B3', 'w', -66.5, 1.5, F.wallBox ? F.wallBox(0.4, 0.5, 0.15) : sign(['PANEL 5-B'], 0.4, 0.2));
  for (const [x, z, len, ax] of [[-266, -61.4, 10.6, 'z'], [-261, -65.4, 7.2, 'x'], [-258.6, -73.8, 13.8, 'z'], [-296, -60, 7.8, 'z'], [-300.7, -62.6, 6.4, 'x'], [-305.4, -69.6, 16.6, 'z']]) { const pp = P.pipe(len, ax, 0.05); pp.position.set(x + (ax === 'z' ? 1.15 : 0), 2.5, z + (ax === 'x' ? -1.15 : 0)); K.fx.add(pp); }
  const pm = mat('paper'); K.scraps(-267.1, -66.5, -264.9, -57, 3, 76, pm); K.scraps(-306.5, -77.5, -304.3, -62, 3, 77, pm);
}
// ======================= the control room and the exit =======================
function fControl(G, a, K, L) {
  const pn = new THREE.Group(); pn.position.set(-281, 0, -104 + L.T / 2 + 0.31); a.group.add(pn); a.props.panel = pn;
  const body = new THREE.Mesh(boxGeo(6.2, 1.6, 0.6, 1.2), mat('metalDark', { color: 0x585e56 })); body.position.set(0, 0.8, 0); body.castShadow = true; pn.add(body); a.addCol(-281 - 3.1, 0, -104 + 0.11, -281 + 3.1, 1.6, -104 + 0.11 + 0.62, { occ: 0.6 });
  const scr = P.crtMonitor({ s: 2.2 }); P.restOn(pn, scr, 0, 1.6, -0.05, 0); a.props.panelScreen = scr;
  a.props.buttons = {}; const zf = pn.position.z + 0.3;
  for (const [k, x, col, text, rus] of [['A', -2.2, 0xc02020, 'EMERGENCY DESTRUCT', 'Аварийное уничтожение установки'], ['B', 0, 0xd8b020, 'EMERGENCY EXIT', 'Аварийный выход'], ['C', 2.2, 0x2090c0, 'OPEN CHAMBER', 'Открыть камеру']]) {
    const pl = P.signPlate([text], 1.5, 0.22, { bg: '#c8c8b0', fg: '#201810', size: 15, pw: 256 }); pl.position.set(-281 + x, 1.05, zf + 0.016); a.add(pl);
    a.props.buttons[k] = addButton(a, { x: -281 + x, y: 1.32, z: zf + 0.02, ry: 0, color: col, r: 0.1, label: () => `${rus}`, onPress: () => G.onPanel && G.onPanel(k), canUse: () => true });
    a.props.buttons[k].mesh.scale.setScalar(1.6);
  }
  a.props.panelLamp = a.lamp(-281, 2.6, -100.5, { color: 0xffe8d0, intensity: 7, range: 9 });
  for (const [x, z] of [[-290, -98], [-272, -99]]) { const dk = P.desk(1.8, 0.8, { drawers: false }); K.solid(dk, x, z, 0, 0.4); const m = P.crtMonitor({ s: 1.2 }); P.restOn(K.fx, m, x, 0.765, z - 0.1, 0); }
  a.props.exitDoor = L.named.exit.doorObj;
  // the exit stair: a steep steel ladder up through a hatch at the end of the passage
  { const g = new THREE.Group(); for (const s of [-1, 1]) B(g, 0.05, 2.8, 0.05, s * 0.25, 1.4, 0, ['metal', 0x8a9088]); for (let i = 0; i < 9; i++) B(g, 0.5, 0.03, 0.03, 0, 0.25 + i * 0.3, 0, ['metal', 0x8a9088]); K.against('EX', 'e', -96, g); }
  B(a.group, 0.9, 0.04, 0.9, -257.6, 2.79, -96, ['metalDark', 0x4a4e48]);
  K.wall('EX', 'n', -259.6, 1.9, sign(['EXIT', '↑'], 0.5, 0.26, '#20a040', '#ffffff'));
}
