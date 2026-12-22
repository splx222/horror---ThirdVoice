// Chapter IV, level 4: the archive. The lab stairs come down into a concrete service passage that ends at a ring of
// corridors around the closed stacks. Doors off the ring: the security post, the shredding room, the archivist's office,
// the records desk (pass door: the only way into the stacks and the reading room), the photo archive, the darkroom, the
// audio vault, the microfilm room and, on the far side, the video archive (locked until the card has been read). Every
// corridor looks like the others and all of them loop: it is easy to lose one's way. Daniel's childhood bedroom is its
// own area (another mood) built beside the video room, with the wall between them split cleanly between the two.
import * as THREE from 'three';
import { Area } from '../area.js';
import { Layout } from '../layout.js';
import { placer } from '../place.js';
import * as P from '../props.js';
import * as F from '../furnish.js';
import { mat, flat, glow, boxGeo, labelTex, labelMat } from '../../engine/textures.js';
import { addLocker } from '../../interaction/devices.js';

export const ARCH_MOOD = { fog: [0x16120e, 0.03], ambient: [0x6e604a, 1.8], hemi: [0x7e6e50, 0x2a2418, 1.0], bg: 0x16120e };
export const VHS_MOOD = { fog: [0x0c1410, 0.035], ambient: [0x44584e, 1.4], hemi: [0x50685c, 0x1a241e, 0.8], bg: 0x0c1410 };
export const CHILD_MOOD = { fog: [0x3a2a18, 0.012], ambient: [0xf0c888, 1.9], hemi: [0xffe0a8, 0x7a5a30, 1.15], bg: 0x3a2a18 };
export const CHILD_DARK = { fog: [0x0a0c10, 0.04], ambient: [0x303a48, 0.9], hemi: [0x3a4452, 0x101418, 0.5], bg: 0x0a0c10 };
const DARK_MOOD = { fog: [0x140606, 0.04], ambient: [0x502420, 1.2], hemi: [0x5a2a24, 0x180808, 0.6], bg: 0x140606 };

const PI = Math.PI, BEIGE = ['paintBeige', 0xb4aa90], WAIN = ['woodDark', 0x7a6650], SKIRT = ['woodDark', 0x5a4a3a];
export const ARCH_CORRIDORS = ['P1', 'P2', 'P3', 'P4', 'P5'];

export function* buildArchive(G, world) {
  const a = new Area(world, 'archive', [0, -42, 0], ARCH_MOOD);
  const L = new Layout(a, { h: 2.8 });
  const corr = (o = {}) => ({ kind: 'corridor', floor: 'linoleum', surface: 'tile', floorTexel: 1.6, wall: BEIGE, wallTexel: 1.6, dado: WAIN, dadoH: 0.9, style: 'admin', ...o });
  const room = (o = {}) => ({ kind: 'room', floor: 'linoleum', surface: 'tile', floorTexel: 1.8, wall: BEIGE, wallTexel: 1.6, skirt: SKIRT, style: 'room', stuff: false, ...o });
  const plain = (o = {}) => room({ floor: 'concrete', surface: 'concrete', wall: ['concreteDark', 0xa8a698], wallTexel: 2.6, skirt: null, style: 'concrete', ...o });

  // ---------------- rectangles (local y 0 = world -42) ----------------
  L.rect('P1', -186, -40.4, -174, -37.6, corr({ seed: 71, floor: 'concrete', surface: 'concrete', wall: ['concreteDark', 0xa0a094], dado: null, style: 'concrete', ceil: 'concreteDark' })); // service passage from the lab stairs
  L.rect('P2', -188.8, -54.8, -186, -24.4, corr({ seed: 72 }));
  L.rect('P3', -211.6, -27.2, -188.8, -24.4, corr({ seed: 73 }));
  L.rect('P4', -211.6, -54.8, -188.8, -52, corr({ seed: 74 }));
  L.rect('P5', -214.4, -54.8, -211.6, -24.4, corr({ seed: 75 }));
  L.rect('RO', -196, -52, -188.8, -40.4, room({ seed: 76, wall: ['paintBeige', 0xc0b49a] }));                       // records desk (pass door)
  L.rect('CC', -196, -40.4, -188.8, -27.2, room({ seed: 77, floor: 'carpet', surface: 'tile', wall: ['paintBeige', 0xbcae92] })); // reading room
  L.rect('ST', -211.6, -52, -196, -27.2, room({ seed: 78, h: 3.0, wall: ['paintBeige', 0xa89e86], patches: 2, density: 0.8 })); // the stacks
  L.rect('SEC', -186, -46, -177, -40.4, room({ seed: 79, wall: ['paintGreen', 0x8a9a80] }));                         // security post
  L.rect('SH', -186, -54.8, -177, -46, plain({ seed: 80, patches: 2 }));                                             // records disposal (shredding)
  L.rect('AO', -186, -37.6, -177, -29, room({ seed: 81, floor: 'carpet', surface: 'tile', wall: ['paintBeige', 0xc8bca0] })); // archivist's office
  L.rect('PH', -200, -62, -188.8, -54.8, room({ seed: 82 }));                                                         // photo archive
  L.rect('DR', -211.6, -62, -200, -54.8, plain({ seed: 83, wall: ['concreteDark', 0x6a6460] }));                     // darkroom
  L.rect('AR', -211.6, -24.4, -200, -17.6, plain({ seed: 84 }));                                                     // audio vault
  L.rect('MF', -200, -24.4, -188.8, -17.6, room({ seed: 85 }));                                                      // microfilm
  L.rect('VR', -222, -46, -214.4, -32, room({ seed: 86, floor: 'carpet', surface: 'tile', wall: ['paintGreen', 0x98a890], skirt: SKIRT, patches: 1 })); // viewing room (reconstruction logs)
  L.rect('VL', -232, -46, -222, -32, room({ seed: 87, floor: 'linoleum', wall: ['paintGreen', 0x7e8e76], patches: 1, density: 0.7 }));                // video library

  // ---------------- links ----------------
  L.open('P1', null, { edge: 'e', h: 2.8 });   // the lab stairs come down here
  L.open('P1', 'P2'); L.open('P2', 'P3'); L.open('P2', 'P4'); L.open('P3', 'P5'); L.open('P4', 'P5');
  const wood = { mat: 'woodDark', tint: 0xc8b8a0 };
  L.door('P2', 'RO', { at: -47.5, name: 'ro', door: { ...wood, locked: true, needs: 'pass', onLockedUse: () => { if (!G.has('pass')) G.sub('Дверь заперта. Нужен пропуск.', null, 2.6); } }, sign: ['ARCHIVE — LEVEL 4', 'AUTHORIZED ONLY'] });
  L.door('RO', 'ST', { at: -44.0, door: wood, sign: ['STACKS'] });
  L.door('RO', 'CC', { at: -192.4, door: wood, sign: ['READING ROOM'] });
  L.open('CC', 'ST', { at: -33.0, w: 2.2, h: 2.4 });
  L.door('P1', 'SEC', { at: -180.5, door: { mat: 'woodDark', tint: 0xa8b0a0 }, sign: ['SECURITY'] });
  L.glass('P1', 'SEC', { at: -184.0, w: 1.6, y: 0.95, h: 1.0 });
  L.door('P2', 'SH', { at: -50.5, door: { metal: true, tint: 0x8a8a80 }, sign: ['RECORDS DISPOSAL'] });
  L.door('P1', 'AO', { at: -181.0, door: wood, sign: ['ARCHIVIST'] });
  L.door('P4', 'PH', { at: -193.0, door: wood, sign: ['PHOTO ARCHIVE'] });
  L.door('P4', 'DR', { at: -205.0, door: { mat: 'woodDark', tint: 0x6a5a50 }, sign: ['DARKROOM', 'KEEP CLOSED'], signBg: '#b83a2a', signFg: '#f0e8d8' });
  L.door('P3', 'AR', { at: -206.0, door: { metal: true, tint: 0x8a9088 }, sign: ['AUDIO VAULT'] });
  L.door('P3', 'MF', { at: -194.0, door: wood, sign: ['MICROFILM'] });
  L.door('P5', 'VR', { at: -39.0, name: 'vr', door: { ...wood, locked: true }, sign: ['VIDEO ARCHIVE', 'RECONSTRUCTION LOGS'] });
  L.open('VR', 'VL', { at: -36.4, w: 1.6, h: 2.3 });
  L.door('VL', null, { edge: 'w', at: -39.0, w: 1.0, name: 'west', door: { mat: 'woodDark', tint: 0xa8b0a0, locked: true, onLockedUse: () => G.sub('Заперто.', null, 2) }, sign: ['LEVEL 5', 'CENTRAL HALL'] });
  // the child's room is behind the north wall: its own area builds the far half and the door; this side is wall until scene 13
  L.door('VR', null, { edge: 'n', at: -218.2, w: 1.0, name: 'child', door: false, frame: false, filler: 'closed', fillerOne: true });
  yield* L.buildSteps();
  a.spawn('passage', -178, 0, -39, PI / 2); a.spawn('archive', -190.5, 0, -46.5, PI / 2); a.spawn('video', -215.6, 0, -39, PI / 2);

  // ---------------- lights ----------------
  const fix = (id, x, z, o = {}) => { const r = L.by[id]; return a.fixture(x, z, { y: r.y + r.h - 0.056, dir: o.dir ?? 'x', intensity: o.i ?? 2.8, range: o.range ?? 9, flicker: o.f ?? 'none', len: o.len ?? 1.2, on: o.on, color: o.color ?? 0xf0e0b8, glowColor: o.glow ?? 0xfaf0d0 }); };
  const lamps = {
    P1: fix('P1', -180, -39, { f: 'bad', color: 0xff9070, glow: 0xffb090, i: 2.4 }),
    P2a: fix('P2', -187.4, -50, { dir: 'z' }), P2b: fix('P2', -187.4, -39, { dir: 'z', f: 'slow' }), P2c: fix('P2', -187.4, -29, { dir: 'z', f: 'dying' }),
    P3a: fix('P3', -193, -25.8), P3b: fix('P3', -201, -25.8, { f: 'bad' }), P3c: fix('P3', -209, -25.8, { on: false }),
    P4a: fix('P4', -192, -53.4, { f: 'slow' }), P4b: fix('P4', -201, -53.4), P4c: fix('P4', -209, -53.4, { f: 'dying' }),
    P5a: fix('P5', -213, -50, { dir: 'z', f: 'bad' }), P5b: fix('P5', -213, -39, { dir: 'z' }), P5c: fix('P5', -213, -29, { dir: 'z', on: false }),
    RO: fix('RO', -192.4, -46.2, { i: 2.6 }), CC1: fix('CC', -192.4, -36.5, { i: 2.4 }), CC2: fix('CC', -192.4, -30.6, { f: 'slow', i: 2.2 }),
    STa: fix('ST', -210.2, -46, { dir: 'z', i: 3.0, range: 10 }), STb: fix('ST', -210.2, -34, { dir: 'z', f: 'bad', i: 3.0, range: 10 }), STc: fix('ST', -204.2, -40, { dir: 'z', i: 2.6 }), STd: fix('ST', -198.1, -46, { dir: 'z', i: 2.6 }), STe: fix('ST', -198.1, -32, { dir: 'z', f: 'dying', i: 2.6 }),
    SEC: fix('SEC', -181.5, -43.2, { i: 2.2, f: 'slow' }), SH: fix('SH', -181.5, -50.4, { i: 2.0, f: 'bad' }), AO: fix('AO', -181.5, -33.3, { i: 2.2 }),
    PH: fix('PH', -194.4, -58.4, { i: 2.4 }), AR: fix('AR', -205.8, -21, { i: 2.0, f: 'slow' }), MF: fix('MF', -194.4, -21, { i: 2.2 }),
    VR1: fix('VR', -218.2, -40, { dir: 'z', f: 'bad', i: 2.6, range: 10, color: 0xd8e8d8, glow: 0xe8f4e8 }), VR2: fix('VR', -218.2, -34.2, { len: 1.0, i: 1.8, range: 7, color: 0xd8e8d8, glow: 0xe8f4e8 }),
    VL1: fix('VL', -227, -39, { i: 2.2, f: 'slow', range: 8, color: 0xd8e8d8, glow: 0xe8f4e8 }), VL2: fix('VL', -227, -44.6, { i: 1.8, f: 'dying', range: 6, color: 0xd8e8d8, glow: 0xe8f4e8 }), VL3: fix('VL', -227, -33.6, { on: false }),
  };
  for (const k of ['P3c', 'P5c', 'VL3']) lamps[k].setOn(false);
  a.props.archLamps = Object.values(lamps); a.props.vLamps = [lamps.VR1, lamps.VR2]; a.props.tzLamp = lamps.STb; a.props.ringLamps = [lamps.P2a, lamps.P2b, lamps.P2c, lamps.P3a, lamps.P3b, lamps.P4a, lamps.P4b, lamps.P4c, lamps.P5a, lamps.P5b];
  // the darkroom: only the red safelight
  a.props.safelight = a.lamp(-205.8, 2.4, -58.4, { color: 0xff2a14, intensity: 3.2, range: 8 });

  // ---------------- furniture ----------------
  const K = placer(G, a);
  for (const fn of [fPassage, fSecurity, fShred, fArchivist, fRecords, fReading, fStacks, fPhoto, fDarkroom, fAudio, fMicrofilm, fVideo, fLibrary, fCorridors]) { fn(G, a, K, L); yield; }
  yield* K.doneSteps(); yield* L.dressSteps();

  // ---------------- story hooks ----------------
  const D = (n) => L.named[n].doorObj;
  a.props.door = D('ro'); a.props.doorW = D('vr'); a.props.westDoor = D('west'); a.props.childLink = L.named.child;
  a.props.corridors = ARCH_CORRIDORS;
  a.props.vrDoorPt = a.W(-214.4, 1.1, -39); a.props.roDoorPt = a.W(-188.8, 1.1, -47.5);

  // ---------------- the lab stairs, seen from below ----------------
  // the stairwell itself belongs to the medical wing; when that wing is not drawn (a saved game resumed down here, the later
  // scenes) a plain copy of the stairwell stands in for it, so the passage never ends in a black void; a collider stops the
  // walk up it then. Shown only while the medical wing is hidden (both at once would put two surfaces in one plane).
  {
    const stub = new THREE.Group(); stub.visible = false; a.group.add(stub);
    const sb = (x0, y0, z0, x1, y1, z1, m) => a.box((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2, x1 - x0, y1 - y0, z1 - z0, m, { parent: stub, jit: false, cast: false, texel: 1.6 });
    const run = 12 / 18, rise = 6 / 18, Z0 = -40.4, Z1 = -37.6, conc = ['concreteDark', 0xa0a094];
    for (let i = 0; i < 18; i++) sb(-174 + i * run, -0.2, Z0, -174 + (i + 1) * run, (i + 1) * rise, Z1, 'concrete');
    sb(-162, -0.2, Z0, -152.6, 6, Z1, 'concrete');                                    // the lab passage at the top
    sb(-174, -0.2, Z0 - 0.2, -152.4, 8.8, Z0, conc); sb(-174, -0.2, Z1, -152.4, 8.8, Z1 + 0.2, conc); // side walls
    sb(-174, 8.8, Z0 - 0.2, -152.4, 9.0, Z1 + 0.2, 'concreteDark');                    // ceiling
    sb(-174, 2.8, Z0, -173.9, 8.8, Z1, conc);                                         // the wall above the opening down here
    sb(-152.6, 6, Z0, -152.4, 8.8, Z1, conc);                                          // the end wall with the lab door
    sb(-152.64, 6, -39.6, -152.6, 8.1, -38.4, ['metalDark', 0x8a9088]);               // the door, shut
    sb(-152.68, 7.0, -38.55, -152.64, 7.12, -38.48, ['metalDark', 0x4a4c48]);          // its handle
    // a rail up the north wall
    { const len = Math.hypot(12, 6), r = sb(-168 - len / 2, 3.88, Z1 - 0.07, -168 + len / 2, 3.93, Z1 - 0.03, ['metalDark', 0x5a5650]); r.rotation.z = Math.atan2(6, 12); }
    const block = a.addCol(-174.2, 0, -40.4, -173.9, 2.8, -37.6, { occ: 0.6, tag: 'wall' }); block.enabled = false;
    a.onUpdate(() => { const med = world.areas.medical, on = !(med && world.isActive(med)); if (stub.visible !== on) { stub.visible = on; block.enabled = on; } });
    a.props.stairStub = stub;
  }

  // ---------------- zones ----------------
  for (const r of L.R) {
    const cor = r.kind === 'corridor', vr = r.id === 'VR' || r.id === 'VL', dark = r.id === 'DR';
    const amb = cor ? { roomtone: { vol: 0.3 }, ventilation: { vol: 0.12 }, drone: { vol: 0.08 } } : vr ? { roomtone: { vol: 0.3 }, hum: { vol: 0.08 }, tapeHiss: { vol: 0.015 } }
      : r.id === 'ST' || r.id === 'RO' || r.id === 'CC' ? { roomtone: { vol: 0.3 }, ventilation: { vol: 0.08 }, clockTick: { vol: 0.05 } } : dark ? { roomtone: { vol: 0.2 }, hum: { vol: 0.05 } } : { roomtone: { vol: 0.32 }, ventilation: { vol: 0.06 } };
    a.zone([r.x0, r.y - 3, r.z0], [r.x1, r.y + r.h + 1.2, r.z1], { name: 'arc-' + r.id, reverb: cor ? 'corridor' : r.id === 'ST' ? 'room' : 'small', wet: cor ? 0.6 : 0.45, amb, mood: vr ? VHS_MOOD : dark ? DARK_MOOD : ARCH_MOOD, priority: cor ? 1 : 4 });
  }
  yield* a.bakeSteps();
  return a;
}

// ======================= furniture, room by room =======================
const B = (g, w, h, d, x, y, z, m, o = {}) => { const q = new THREE.Mesh(boxGeo(w, h, d, o.texel ?? 1), typeof m === 'string' ? mat(m) : Array.isArray(m) ? mat(m[0], { color: m[1] }) : m); q.position.set(x, y, z); if (o.ry) q.rotation.y = o.ry; if (o.rx) q.rotation.x = o.rx; q.castShadow = o.cast !== false; q.receiveShadow = true; g.add(q); return q; };
const sign = (lines, w = 0.8, h = 0.26, bg = '#c8c0a0') => P.signPlate(lines, w, h, { bg, size: 15, pw: 256 });
// a counter (records desk / guard desk) w long, front +z: body, top, a knee-hole shelf behind
function counter(w, color = 0x9a8268) {
  const g = new THREE.Group(); B(g, w, 1.0, 0.5, 0, 0.5, 0, ['wood', color]); B(g, w + 0.06, 0.04, 0.62, 0, 1.02, 0.02, ['woodDark', 0x5a4632]);
  B(g, w - 0.1, 0.03, 0.4, 0, 0.72, -0.45, ['wood', color - 0x101010]); for (const x of [-w / 2 + 0.05, w / 2 - 0.05]) B(g, 0.04, 0.705, 0.04, x, 0.3525, -0.62, ['metalDark', 0x444440]);
  g.userData.top = 1.04; g.userData.shelf = 0.735; return g;
}
// a paper sack (shredded paper), a lumpy bag standing on the floor
function sack(seed = 1, s = 1) {
  const g = new THREE.Group(); const geo = new THREE.DodecahedronGeometry(0.3, 1); const p = geo.attributes.position; let sd = seed * 977 + 13; const r = () => ((sd = (sd * 16807) % 2147483647) / 2147483647);
  for (let i = 0; i < p.count; i++) { const y = p.getY(i); p.setXYZ(i, p.getX(i) * (0.85 + r() * 0.2), y * (y > 0 ? 1.25 : 0.9), p.getZ(i) * (0.85 + r() * 0.2)); } geo.computeVertexNormals();
  const m = new THREE.Mesh(geo, mat('paper', { color: 0xd8d4c4 })); m.scale.setScalar(s); m.castShadow = true; m.receiveShadow = true; g.add(m);
  const tie = new THREE.Mesh(new THREE.CylinderGeometry(0.06 * s, 0.1 * s, 0.12 * s, 6), mat('paper', { color: 0xc8c4b0 })); tie.position.y = 0.4 * s; g.add(tie); return g;
}
function shredder() { // office shredder on its bin, front +z
  const g = new THREE.Group(); B(g, 0.55, 0.75, 0.45, 0, 0.375, 0, ['plastic', 0x5a5e5a]); B(g, 0.58, 0.16, 0.48, 0, 0.83, 0, ['plastic', 0x3a3c3a]);
  B(g, 0.4, 0.012, 0.02, 0, 0.912, 0.02, flat(0x0a0a0a), { cast: false }); B(g, 0.05, 0.03, 0.01, 0.2, 0.86, 0.245, flat(0x40a040), { cast: false }); B(g, 0.45, 0.4, 0.01, 0, 0.4, 0.231, ['plastic', 0x4a4e4a], { cast: false });
  return g;
}
function enlarger() { // photographic enlarger on its baseboard, front +z
  const g = new THREE.Group(); B(g, 0.5, 0.03, 0.6, 0, 0.015, 0.05, ['woodDark', 0x3a3a38]); B(g, 0.05, 0.9, 0.05, 0, 0.48, -0.2, ['metalDark', 0x2a2a2a]);
  B(g, 0.18, 0.2, 0.2, 0, 0.8, -0.08, ['metalDark', 0x303030]); const l = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.045, 0.1, 8), mat('metalDark', { color: 0x1a1a1a })); l.position.set(0, 0.65, -0.05); g.add(l); return g;
}
function devTrays() { // three developing trays with liquid, front +z
  const g = new THREE.Group(); [0x6a7a60, 0x7a6a50, 0x5a6a70].forEach((c, i) => { const x = (i - 1) * 0.36; B(g, 0.32, 0.06, 0.26, x, 0.03, 0, ['plastic', [0xb03020, 0x2a2a2a, 0x3a5a9a][i]]); B(g, 0.28, 0.004, 0.22, x, 0.05, 0, flat(c), { cast: false }); }); return g;
}
function hangingPhotos(len, n, seed = 1) { // a drying line across the room with prints clipped to it, along local x
  const g = new THREE.Group(); const wire = new THREE.Mesh(new THREE.CylinderGeometry(0.004, 0.004, len, 4), flat(0x202020)); wire.rotation.z = PI / 2; g.add(wire);
  let sd = seed * 131 + 7; const r = () => ((sd = (sd * 16807) % 2147483647) / 2147483647);
  for (let i = 0; i < n; i++) { const x = -len / 2 + 1.0 + (i * (len - 2.0)) / Math.max(1, n - 1) + (r() - 0.5) * 0.1; const ph = P.photoMesh(i === Math.floor(n / 2) ? 'child' : 'mother'); ph.scale.setScalar(1.6); ph.rotation.order = 'YXZ'; ph.rotation.set(0, (r() - 0.5) * 0.3, 0); ph.children.forEach((c) => { c.rotation.x = PI / 2; }); ph.position.set(x, -0.1, 0); g.add(ph); B(g, 0.02, 0.04, 0.012, x, -0.005, 0, flat(0x8a8a80), { cast: false }); }
  return g;
}
function lightTable(w = 1.4, d = 0.8) { // glowing glass top on a metal frame, front +z
  const g = new THREE.Group(); B(g, w, 0.08, d, 0, 0.82, 0, ['metalDark', 0x5a5e58]); const top = new THREE.Mesh(boxGeo(w - 0.1, 0.012, d - 0.1, 1), glow(0xe8ecd8, 0.7)); top.position.y = 0.866; g.add(top);
  for (const [x, z] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) B(g, 0.04, 0.78, 0.04, x * (w / 2 - 0.05), 0.39, z * (d / 2 - 0.05), ['metalDark', 0x444440]);
  g.userData.top = 0.872; return g;
}
function tapeCabinet() { // low cabinet for video cassettes, front +z
  const g = new THREE.Group(); B(g, 1.25, 0.64, 0.5, 0, 0.32, 0, ['woodDark', 0x6a5a44], { texel: 1.2 }); for (const x of [-0.3, 0.3]) B(g, 0.58, 0.5, 0.012, x, 0.33, 0.256, ['wood', 0x5a4a38], { cast: false });
  for (const x of [-0.06, 0.06]) B(g, 0.02, 0.08, 0.02, x, 0.42, 0.27, 'metal', { cast: false }); g.userData.top = 0.64; return g;
}

function fPassage(G, a, K, L) {
  K.wall('P1', 'n', -176.2, 1.85, sign(['LEVEL 4', 'ARCHIVE & RECORDS'], 0.9, 0.3, '#c0c0b0'));
  K.against('P1', 's', -184.6, P.boxStack(3)); K.put(F.fallenTile(2.8, 21), -178.6, -38.8, 0.3);
  K.scraps(-185.6, -40.1, -174.4, -37.9, 5, 41, mat('paper'));
}
function fSecurity(G, a, K, L) {
  // the guard watched the passage through the window: desk under it, a dead monitor, the sign-in ledger, the key board
  const dk = P.desk(1.4, 0.7, { drawers: false }); K.against('SEC', 's', -184.0, dk); const zt = -40.4 - L.T / 2 - 0.018 - 0.004 - 0.35;
  K.on(P.crtMonitor({ s: 0.8 }), -184.4, 0.765, zt + 0.05, PI); K.on(P.phoneProp(), -183.5, 0.765, zt + 0.1, PI - 0.3); K.on(F.paperPile(3, 7), -183.75, 0.765, zt - 0.17, 0.2);
  K.solid(P.officeChair({}), -184.0, -41.9, 0.2);
  K.cabinetAgainst('SEC', 'w', -43.8, { n: 4, color: 0x7a8478, live: false }); K.against('SEC', 'n', -183.5, F.metalCabinet(0.9, 1.9, 0.45, 0x6a7468));
  K.wall('SEC', 'e', -43.8, 1.5, F.wallBox(0.5, 0.6, 0.06, 0x6a5a44)); K.wall('SEC', 'n', -180.0, 1.7, F.noticeBoard(1.0, 0.7, 61));
  K.solid(P.chair({ fallen: 1.3 }), -179.4, -44.6, 0.8, 0.2); K.against('SEC', 'e', -41.6, F.trashBin(true, 51));
}
function fShred(G, a, K, L) {
  // November 1986: somebody tried to destroy the records. Shredders, sacks of strips, a cart of files that never made it
  K.against('SH', 'e', -52.0, shredder()); K.against('SH', 'e', -49.6, shredder());
  for (const [x, z, s, sd] of [[-178.3, -54.0, 1.0, 1], [-179.0, -53.7, 0.9, 2], [-180.1, -54.1, 1.05, 3], [-177.9, -47.0, 0.95, 4], [-183.6, -54.0, 1.0, 5]]) K.solid(sack(sd, s), x, z, sd);
  K.solid(F.cart({ load: 'folders', seed: 31 }), -182.6, -50.2, 0.5); K.solid(F.barrel(0x5a5a50), -184.9, -47.3, 0.3);
  K.put(F.scatteredFolders(8, 33, 1.6), -181.6, -48.4); K.put(F.paperPile(7, 34), -184.4, -52.2, 0.4);
  K.wall('SH', 'w', -52.6, 1.75, sign(['BURN BAGS', 'CLASSIFIED WASTE ONLY'], 0.7, 0.26, '#d0b030'));
  K.against('SH', 'n', -185.0, F.trashBin(true, 55)); K.against('SH', 'n', -184.4, F.trashBin(true, 56));
  K.scraps(-185.6, -54.4, -177.4, -46.4, 14, 57, mat('paper', { color: 0xe0dcc8 }));
}
function fArchivist(G, a, K, L) {
  const d = K.desk(-182.4, -31.6, PI, 1.5, 0.75); K.on(F.typewriter(), -182.6, 0.765, -31.5, PI); K.on(F.deskLamp(), -181.85, 0.765, -31.75); K.on(F.mug(0x3a5a8a), -183.0, 0.765, -31.85);
  K.solid(P.officeChair({}), -182.4, -32.65, 0.3);
  K.against('AO', 'w', -33.0, P.shelf(1.8, 2.1, 0.4, 5, { kind: 'binders', fill: 0.85, seed: 91, mat: ['woodDark', 0x6a5038] }));
  K.against('AO', 'e', -35.6, F.armchair(0x6a4a38)); K.solid(F.coatRack(true), -177.8, -29.8);
  K.wall('AO', 'e', -32.4, 1.5, P.mirror(0.7, 1.0, true)); K.wall('AO', 'n', -184.0, 1.75, F.framedPicture(0.6, 0.45, 1));
  K.cabinetAgainst('AO', 's', -179.4, { n: 3, color: 0x8a8070, live: false }); K.against('AO', 's', -180.0, F.trashBin(true, 61));
}
function fRecords(G, a, K, L) {
  // the records desk: the clerk faced the pass door; card catalogues, the sign-out ledger, the clock that stopped
  const ct = counter(2.4); K.put(ct, -191.2, -48.6, PI / 2); K.col(-191.35, -48.6, 2.46, 1.0, 1.05, PI / 2, 0.3);
  K.on(F.paperPile(4, 71), -190.95, ct.userData.top, -49.2, 0.2); K.on(P.phoneProp(), -191.05, ct.userData.top, -47.6, -PI / 2 + 0.3);
  K.solid(P.officeChair({}), -192.45, -48.9, PI / 2 + 0.4);
  K.against('RO', 'w', -50.2, F.cardCatalog(6, 6)); K.against('RO', 'w', -48.9, F.cardCatalog(6, 6));
  K.against('RO', 'n', -194.4, P.shelf(1.8, 2.1, 0.45, 5, { kind: 'boxes', fill: 0.7, seed: 72 }));
  K.wall('RO', 'n', -191.0, 2.25, P.wallClock('23:47', { stopped: true }));
  K.wall('RO', 'e', -43.6, 1.6, F.poster(['ARCHIVE INDEX', '', 'A–F   ROW 1', 'G–M   ROW 2', 'N–S   ROW 3', 'T–Z   ROW 4', '', 'VIDEO ARCHIVE', '  WEST CORRIDOR'], 0.7, 0.9, { pw: 128, size: 10 }));
  for (const z of [-42.4, -41.8]) K.solid(P.chair({}), -189.6, z, -PI / 2, 0.2);
}
function fReading(G, a, K, L) {
  // the reading room: two long tables; on one, the incident report, Elizabeth's notes and the emergency protocol
  for (const [z, s] of [[-36.6, 0], [-30.9, 1]]) {
    const t = P.table(2.2, 0.9, 0.78, ['woodDark', 0x8a7458]); K.solid(t, -192.4, z, 0, 0.3); const tt = t.userData.top;
    K.on(F.deskLamp(), -193.3, tt, z - 0.25);
    if (s === 0) { K.item('incident', -192.6, tt, z + 0.05, 0.25); K.item('notes_elizabeth', -191.95, tt, z - 0.12, -0.3); K.item('protocol', -191.4, tt, z + 0.15, 0.1); }
    else { K.on(F.paperPile(5, 81), -191.6, tt, z, 0.3); K.on(F.scatteredFolders(3, 82, 0.4), -192.7, tt, z + 0.1); }
    K.solid(P.chair({}), -192.9, z + 0.8, PI, 0.2); K.solid(P.chair({ fallen: s ? 1.2 : 0 }), -191.6, z - 0.85, s ? 0.6 : 0, 0.2);
  }
  const ft = P.table(0.9, 0.6, 0.75, ['wood', 0x9a8466]); K.against('CC', 'e', -28.6, ft); K.on(F.microfiche(), -188.8 - L.T / 2 - 0.018 - 0.004 - 0.3, ft.userData.top, -28.6, -PI / 2);
  K.against('CC', 'e', -38.4, P.shelf(1.8, 2.1, 0.4, 5, { kind: 'binders', fill: 0.8, seed: 83, mat: ['woodDark', 0x6a5038] }));
  K.wall('CC', 'e', -33.6, 1.7, F.framedPicture(0.7, 0.5, 2)); K.against('CC', 's', -190.0, F.trashBin(false, 84));
}
function fStacks(G, a, K, L) {
  // four double rows of steel shelving, each broken by cross aisles in different places: a small maze
  const rows = [[-208.4, [-39.2]], [-205.6, [-46.2, -33.4]], [-202.8, [-42.6]], [-200.0, [-48.0, -36.4]]];
  let seed = 100;
  for (const [x, gaps] of rows) {
    const cuts = [-50.4, ...gaps.flatMap((g) => [g - 0.75, g + 0.75]), -28.6]; // segments of shelving between the cross aisles
    for (let k = 0; k < cuts.length; k += 2) {
      const s0 = cuts[k], s1 = cuts[k + 1], n = Math.floor((s1 - s0) / 1.8 + 1e-6), start = s0 + (s1 - s0 - n * 1.8) / 2;
      for (let u = 0; u < n; u++) {
        const zc = start + 0.9 + u * 1.8, kind = 'boxes';
        for (const s of [-1, 1]) K.put(P.shelf(1.8, 2.2, 0.45, 5, { kind, fill: 0.55 + ((seed * 37) % 40) / 100, seed: seed++ }), x + s * 0.2275, zc, s > 0 ? PI / 2 : -PI / 2);
        K.col(x, zc, 0.92, 1.8, 2.2, 0, 0.6);
      }
    }
  }
  // the cabinet bank on the west wall: A–F, G–M, N–S, T–Z. T–Z has been emptied; Daniel's file is all that is left in it
  const names = ['A - F', 'G - M', 'N - S', 'T - Z'], bank = [];
  for (let i = 0; i < 4; i++) {
    const z = -41.1 + i * 0.56, c = K.cabinetAgainst('ST', 'w', z, { n: 3, color: 0xb8c2b0, files: i !== 3 }); bank.push(c);
    K.wall('ST', 'w', z, 1.4, P.signPlate([names[i]], 0.3, 0.12, { bg: '#d8d0b0', size: 12, pw: 128 }));
  }
  const tz = bank[3], dr = tz.drawers[1]; a.props.tz = tz; a.props.tzDrawer = dr; a.props.tzPos = tz.group.getWorldPosition(new THREE.Vector3()).setY(a.origin.y + 1.0);
  a.props.cardIt = K.itemIn(dr, 'card09d', -0.08, -0.27, 0.05, { hitbox: [0.3, 0.12, 0.3, 0, 0.02, 0], onTaken: () => G.onCardRead && G.onCardRead() });
  a.props.photoIt = K.itemIn(dr, 'photo09d', 0.1, -0.13, -0.15, { hitbox: [0.2, 0.12, 0.2, 0, 0.02, 0] });
  // the sorting table by the door, a cart, the ladder, a unit that fell across an aisle, cartons
  const st = P.table(1.6, 0.8, 0.8, ['metal', 0xa8a898]); K.solid(st, -198.0, -49.6, 0, 0.3); K.on(F.scatteredFolders(5, 91, 0.6), -198.1, st.userData.top, -49.6); K.on(F.paperPile(3, 92), -197.5, st.userData.top, -49.75, 0.4);
  K.solid(F.cart({ load: 'folders', seed: 93 }), -198.6, -40.6, 0.25); K.solid(F.stepLadder(1.6, false), -207.0, -44.0, 0.3);
  { const fs = P.shelf(1.8, 2.2, 0.45, 5, { kind: 'boxes', fill: 0.3, seed: 94 }); const hold = new THREE.Group(); fs.rotation.order = 'YXZ'; fs.rotation.set(-PI / 2, PI / 2 + 0.08, 0); hold.add(fs); P.restOn(K.fx, hold, -197.9, 0, -37.5, 0); { const bb = new THREE.Box3().setFromObject(hold), c = bb.getCenter(new THREE.Vector3()); hold.position.x += -197.85 - (c.x - a.origin.x); hold.position.z += -37.5 - (c.z - a.origin.z); } K.colObj(hold, 0.4); K.put(F.scatteredFolders(6, 95, 1.0), -198.2, -35.6); } // a unit that toppled into the open strip
  K.against('ST', 's', -198.8, P.boxStack(4)); K.against('ST', 'n', -210.6, P.boxStack(3)); K.solid(F.crate(0.6, 96), -197.4, -28.4, 0.2);
  const lk = addLocker(a, { x: -197.2, z: -52 + L.T / 2 + 0.018 + 0.256, ry: 0, hide: true, id: 'locker-archive', color: 0x7a7060 }); a.props.hideLocker = lk;
  K.scraps(-211, -51.5, -196.6, -27.7, 16, 97, mat('paper'));
}
function fPhoto(G, a, K, L) {
  // the photo archive: flat files, a light table with prints still on it, boards of pinned photographs
  const lt = lightTable(1.4, 0.8); K.solid(lt, -194.4, -58.2, 0, 0.3);
  for (const [dx, dz, r, k] of [[-0.35, -0.1, 0.2, 'mother'], [-0.05, 0.12, -0.3, 'mother'], [0.3, -0.08, 0.1, 'child']]) { const ph = P.photoMesh(k); ph.scale.setScalar(1.4); P.restOn(K.fx, ph, -194.4 + dx, lt.userData.top, -58.2 + dz, r); }
  for (const x of [-198.6, -197.4]) K.against('PH', 'n', x, F.metalCabinet(1.0, 1.1, 0.7, 0x7a8070, 'chem'));
  K.against('PH', 'n', -191.0, P.shelf(1.8, 2.1, 0.45, 5, { kind: 'boxes', fill: 0.8, seed: 101 }));
  K.wall('PH', 'w', -58.4, 1.6, F.noticeBoard(1.4, 0.9, 102)); K.wall('PH', 'e', -58.4, 1.6, F.noticeBoard(1.2, 0.8, 103));
  K.solid(P.chair({}), -194.9, -57.1, PI + 0.3, 0.2);
}
function fDarkroom(G, a, K, L) {
  // red light, the enlarger, the developing sink, prints hung up to dry across the room; one of them is the boy
  const bench = P.table(2.4, 0.7, 0.9, ['woodDark', 0x4a4038]); K.against('DR', 'n', -207.4, bench); const zb = -62 + L.T / 2 + 0.004 + 0.35;
  K.on(devTrays(), -207.4, bench.userData.top, zb, 0); K.on(F.paperPile(3, 111), -206.6, bench.userData.top, zb + 0.05, 0.2);
  const eb = P.table(1.0, 0.7, 0.9, ['woodDark', 0x4a4038]); K.against('DR', 'w', -58.0, eb); K.on(enlarger(), -211.6 + L.T / 2 + 0.004 + 0.35, eb.userData.top, -58.0, PI / 2);
  K.against('DR', 'e', -57.4, P.shelf(1.4, 1.9, 0.4, 4, { kind: 'jars', fill: 0.8, seed: 112 }));
  for (const [z, n, s] of [[-57.2, 6, 1], [-59.6, 5, 2]]) { const hp = hangingPhotos(11.6 - L.T - 0.002, n, s); hp.position.set(-205.8, 2.05, z); K.fx.add(hp); }
  K.solid(P.chair({}), -207.4, -60.4, PI + 0.2, 0.2);
  K.wall('DR', 's', -202.0, 2.0, sign(['SAFELIGHT ONLY', 'DO NOT OPEN DOOR'], 0.7, 0.26, '#b83a2a'));
}
function fAudio(G, a, K, L) {
  // the audio vault: reels of every session, shelf after shelf; the reel deck they were checked on
  for (const x of [-209.6, -207.6, -205.6, -203.6]) K.against('AR', 's', x, P.shelf(1.8, 2.2, 0.45, 5, { kind: 'boxes', fill: 0.9, seed: Math.round(-x * 3) }));
  K.against('AR', 'w', -21.8, F.reelDeck()); K.against('AR', 'e', -21.4, F.rackEquip(1.8, 121));
  const t = P.table(1.2, 0.6, 0.76, ['metal', 0x9a9a90]); K.solid(t, -203.2, -21.4, 0, 0.3); K.on(P.tapeMesh(['SESSION', '214']), -203.45, t.userData.top, -21.4, 0.3); K.on(P.tapeMesh(['SESSION', '215']), -202.9, t.userData.top, -21.3, -0.2);
  K.solid(P.chair({}), -203.2, -22.3, 0, 0.2);
}
function fMicrofilm(G, a, K, L) {
  for (const x of [-197.6, -195.4]) { const t = P.table(1.0, 0.6, 0.75, ['wood', 0x9a8466]); K.against('MF', 's', x, t); K.on(F.microfiche(), x, t.userData.top, -17.6 - L.T / 2 - 0.018 - 0.004 - 0.3, PI); K.solid(P.chair({ fallen: x > -196 ? 1.2 : 0 }), x, -19.3, x > -196 ? 0.7 : 0, 0.2); }
  K.against('MF', 'e', -21.0, F.cardCatalog(5, 6));
  for (let i = 0; i < 3; i++) K.cabinetAgainst('MF', 's', -191.6 + i * 0.56, { n: 4, color: 0x8a948a, live: i === 1 });
  K.wall('MF', 'w', -21.0, 1.7, sign(['MICROFILM', 'RETURN REELS TO DESK'], 0.7, 0.26));
}
function fVideo(G, a, K, L) {
  // the viewing room: the TV and VCR at the south wall, where the NOV 19 cassettes were watched; a few chairs in rows as if for
  // a screening; the editing desk; the monitoring rack; a camera on its tripod. The child's door will open in the north wall.
  const T2 = L.T / 2 + 0.018 + 0.004, zS = -32 - T2;
  const tb = P.table(1.5, 0.6, 0.6, ['woodDark', 0x7a6a50]); K.against('VR', 's', -218.2, tb); const tz = zS - 0.3, tt = tb.userData.top ?? 0.625;
  const tv = P.tvSet(); P.restOn(a.group, tv, -218.6, tt, tz, PI); a.props.tv = tv;
  const vc = P.vcr(); P.restOn(a.group, vc, -217.75, tt, tz + 0.05, PI); a.props.vcr = vc;
  a.props.tvPos = tv.getWorldPosition(new THREE.Vector3()).add(new THREE.Vector3(0, 0.3, 0)); a.props.vcrPos = vc.getWorldPosition(new THREE.Vector3()).add(new THREE.Vector3(0, 0.05, 0));
  const cab = tapeCabinet(); K.against('VR', 's', -220.6, cab); const cz = zS - 0.25, ctop = cab.userData.top;
  a.props.vtapes = [];
  for (let i = 0; i < 5; i++) {
    const g = new THREE.Group(); const body = new THREE.Mesh(boxGeo(0.19, 0.03, 0.105, 1), flat(0x181818)); body.position.y = 0.015; body.castShadow = true;
    const lb = new THREE.Mesh(new THREE.PlaneGeometry(0.1, 0.05), labelMat(labelTex(i === 4 ? ['DIRECTOR', 'NOV 19'] : i === 3 ? ['HOME', 'NOV 19'] : ['NOV 19', '#' + (i + 1)], { w: 64, h: 32, size: 11, bg: '#d8d4bc' }))); lb.rotation.x = -PI / 2; lb.position.y = 0.0305; g.add(body, lb);
    g.position.set(-221.04 + i * 0.22, ctop + 0.001, cz + 0.1); g.rotation.y = 0.1 * (i - 2); a.add(g); a.props.vtapes.push(g);
  }
  const lg = K.item('LOG4', -220.6, ctop, cz - 0.12, 0.4); lg.mesh.visible = false; lg.enabled = false; a.props.log4 = lg; a.props.log4Mesh = lg.mesh; a.props.log4Pos = lg.mesh.getWorldPosition(new THREE.Vector3()).add(new THREE.Vector3(0, 0.05, 0));
  K.wall('VR', 's', -216.2, 1.9, sign(['RECONSTRUCTION LOGS', 'DO NOT REMOVE TAPES'], 0.9, 0.26, '#c0c8b8'));
  // the viewer's chair right in front of the set, two short rows of folding chairs behind it (one knocked over)
  K.solid(P.officeChair({}), -218.3, -34.9, 0, 0.2);
  for (const [x, z, ry, f] of [[-219.8, -36.6, 0.05, 0], [-218.9, -36.6, -0.04, 0], [-218.0, -36.6, 0.1, 0], [-219.6, -37.9, 0, 0], [-218.4, -38.1, 1.2, 1.3]]) K.solid(P.chair({ fallen: f }), x, z, ry, 0.2);
  // the editing desk on the west wall: two monitors, the reel deck, a logbook; cables run off it along the floor
  const ed = P.desk(1.8, 0.75, { drawers: true }); K.against('VR', 'w', -42.4, ed); const ex = -222 + T2 + 0.375;
  for (const [dz, s] of [[-0.45, 1.0], [0.35, 0.9]]) { const m = P.crtMonitor({ s }); P.restOn(K.fx, m, ex - 0.08, 0.765, -42.4 + dz, PI / 2); }
  K.on(F.paperPile(2, 151), ex + 0.12, 0.765, -41.65, PI / 2 + 0.2);
  K.solid(P.officeChair({}), ex + 0.85, -42.3, -PI / 2 + 0.3, 0.2);
  K.against('VR', 'w', -44.8, F.reelDeck());
  for (let i = 0; i < 3; i++) { const cb = P.pipe(3.2 + i * 0.6, 'x', 0.018, ['black', 0x1a1a1a]); cb.position.set(-219.9 + i * 0.3, 0.019 + i * 0.0021, -43.3 - i * 0.22); K.fx.add(cb); }
  // the monitoring rack on the east wall, north of the corridor door; the camera that filmed the reconstructions
  K.against('VR', 'e', -43.6, F.rackEquip(1.9, 152));
  K.solid(cameraTripod(), -216.0, -45.0, -2.4, 0.2);
  K.against('VR', 'e', -34.0, F.metalCabinet(0.9, 1.9, 0.45, 0x6a7468, 'tapes')); K.against('VR', 'e', -35.3, F.trashBin(true, 131));
  K.scraps(-221.6, -45.6, -214.8, -32.4, 6, 153, mat('paper'));
}
function fLibrary(G, a, K, L) {
  // the video library: rows of shelving full of cassettes, every reconstruction since 1986; the aisle to the far door
  // runs straight through the middle at z -39, the archway to the viewing room is at the south-east corner
  for (const [zc, n, x0] of [[-44.2, 4, -230.8], [-41.5, 4, -230.8], [-35.3, 3, -230.8]]) {
    for (let u = 0; u < n; u++) {
      const xc = x0 + 0.9 + u * 1.8;
      for (const s of [-1, 1]) K.put(P.shelf(1.8, 2.1, 0.45, 5, { kind: 'vhs', fill: 0.9, seed: 160 + u * 3 + (zc | 0) + s }), xc, zc + s * 0.2275, s > 0 ? 0 : PI);
      K.col(xc, zc, 1.8, 0.92, 2.1, 0, 0.6);
    }
  }
  K.wall('VL', 'n', -227.0, 2.35, sign(['VIDEO LIBRARY', '1986 — 1998'], 0.9, 0.26, '#c0c8b8'));
  const ct = F.cart({ load: 'folders', seed: 161 }); K.solid(ct, -224.2, -37.6, 0.4, 0.2);
  K.against('VL', 's', -224.6, P.boxStack(2, { seed: 162 }));
  K.against('VL', 'w', -36.0, F.metalCabinet(0.9, 1.4, 0.45, 0x6a7468, 'tapes'));
  { const t = P.table(1.2, 0.6, 0.76, ['metal', 0x9a9a90]); K.against('VL', 'w', -42.2, t); const tx = -232 + L.T / 2 + 0.018 + 0.004 + 0.3; K.on(F.paperPile(3, 163), tx, t.userData.top, -42.4, 0.3); }
  K.scraps(-231.6, -40.3, -222.4, -37.7, 5, 164, mat('paper'));
}
function cameraTripod() { // a studio video camera on a tripod, lens toward +z
  const g = new THREE.Group();
  for (let i = 0; i < 3; i++) { const a = i * 2.094; const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.014, 1.42, 5), mat('metalDark', { color: 0x2a2a2a })); leg.position.set(Math.sin(a) * 0.22, 0.68, Math.cos(a) * 0.22); leg.rotation.set(Math.cos(a) * -0.33, 0, Math.sin(a) * 0.33); leg.castShadow = true; g.add(leg); }
  B(g, 0.06, 0.12, 0.06, 0, 1.4, 0, ['metalDark', 0x222222]); B(g, 0.2, 0.24, 0.46, 0, 1.58, 0.02, ['plastic', 0x2a2a2c]); B(g, 0.12, 0.1, 0.16, 0.0, 1.73, -0.1, ['plastic', 0x1a1a1a]);
  const lens = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.07, 0.16, 8), mat('metalDark', { color: 0x111111 })); lens.rotation.x = PI / 2; lens.position.set(0, 1.58, 0.32); g.add(lens);
  return g;
}
function fCorridors(G, a, K, L) {
  // signs that do not quite agree with each other; carts and cartons left in the corridors; paper everywhere
  K.wall('P2', 'w', -38.0, 1.85, sign(['RECORDS  ↑', 'MICROFILM  ↓'], 0.7, 0.26));
  K.wall('P4', 's', -202.0, 1.85, sign(['PHOTO ARCHIVE', 'DARKROOM'], 0.7, 0.26));
  K.wall('P3', 'n', -199.0, 1.85, sign(['AUDIO VAULT  ←', 'MICROFILM  →'], 0.7, 0.26));
  K.wall('P5', 'e', -46.5, 1.85, sign(['VIDEO ARCHIVE', '↓'], 0.6, 0.26));
  K.wall('P2', 'w', -30.5, 1.1, F.wallFountain());
  K.solid(F.cart({ load: 'folders', seed: 141 }), -213.0, -45.0, PI / 2 + 0.1); K.against('P4', 'n', -197.4, P.boxStack(3)); K.against('P3', 's', -209.6, P.boxStack(2));
  K.against('P2', 'e', -43.0, F.trashBin(true, 142)); K.solid(P.chair({ fallen: 1.4 }), -200.5, -25.7, 0.9, 0.2);
  const pm = mat('paper');
  K.scraps(-188.5, -54.4, -186.3, -24.8, 9, 143, pm); K.scraps(-211.2, -26.9, -189.2, -24.7, 8, 144, pm); K.scraps(-211.2, -54.5, -189.2, -52.3, 8, 145, pm); K.scraps(-214.1, -54.4, -211.9, -24.8, 9, 146, pm);
  K.put(F.fallenTile(2.8, 147), -213.0, -33.0, 0.6); K.put(F.fallenTile(2.8, 148), -195.0, -53.4, 0.2);
}

// ======================= Daniel's childhood bedroom (its own area, its own mood) =======================
export function* buildChild(G, world) {
  // a small bedroom (6 x 5.6 m) behind the north wall of the viewing room: the window, the bed, the desk with the recorder
  const a = new Area(world, 'child', [0, -42, 0], CHILD_MOOD);
  const L = new Layout(a, { h: 2.8 });
  const X0 = -221.2, X1 = -215.2, Z0 = -51.6, Z1 = -46, WX = -218.2;
  L.rect('CR', X0, Z0, X1, Z1, { kind: 'room', floor: ['floorWood', 0xffffff, { clean: true }], surface: 'wood', floorTexel: 2, wall: ['wallpaper', 0xd8c090], wallTexel: 1.6, ceil: ['plaster', 0xe8dcc0, { clean: true }], dado: ['woodDark', 0xc8a880], dadoH: 0.8, style: 'room', dress: false });
  L.open('CR', null, { edge: 'n', at: WX, w: 2.0, y: 0.95, h: 1.3 });                         // the window (it should not exist this deep)
  L.door('CR', null, { edge: 's', at: WX, w: 1.0, name: 'door', door: { mat: 'woodDark', tint: 0xb8a888, hinge: -1 } }); // back onto the viewing room
  yield* L.buildSteps();
  // the window: warm daylight from "outside", a frame with mullions and a sill, a clean pane
  const sun = new THREE.Mesh(new THREE.PlaneGeometry(3.0, 2.2), new THREE.MeshBasicMaterial({ color: 0xfff0c0, fog: false })); sun.position.set(WX, 1.6, Z0 - 0.4); a.group.add(sun); a.props.sun = sun;
  const fm = ['woodDark', 0xe8dcc0], wz = Z0;
  for (const [x, w] of [[WX - 1.035, 0.07], [WX + 1.035, 0.07], [WX, 0.05]]) a.box(x, 1.6, wz, w, 1.3, L.T + 0.04, fm, { cast: false, jit: false });
  a.box(WX, 0.93, wz, 2.14, 0.04, L.T + 0.04, fm, { cast: false, jit: false }); a.box(WX, 2.27, wz, 2.14, 0.04, L.T + 0.04, fm, { cast: false, jit: false });
  a.box(WX, 0.965, wz + L.T / 2 + 0.07, 2.2, 0.03, 0.14, fm, { cast: false, jit: false }); // inner sill
  const pane = new THREE.Mesh(new THREE.PlaneGeometry(2.0, 1.3), new THREE.MeshBasicMaterial({ color: 0xfff8e0, transparent: true, opacity: 0.08, depthWrite: false })); pane.position.set(WX, 1.6, wz - 0.02); pane.renderOrder = 3; a.group.add(pane);
  const sunL = a.lamp(WX, 1.7, Z0 + 0.6, { color: 0xffe6a8, intensity: 12, range: 9 }); a.props.sunLamp = sunL; sunL.base = sunL.base0 = 12;
  const sunL2 = a.lamp(WX, 1.5, -48.8, { color: 0xffd890, intensity: 2.6, range: 6 }); a.props.sunLamp2 = sunL2; sunL2.base = sunL2.base0 = 2.6;
  a.props.door = L.named.door.doorObj; a.props.doorPt = a.W(WX, 1.0, Z1); a.props.windowPt = a.W(WX, 1.5, Z0 - 0.3);
  // furniture: everything as it was the morning he left
  const K = placer(G, a), T2 = L.T / 2 + L.DT + 0.004;
  const bd = P.bed('child'); K.against('CR', 'w', -49.4, bd); a.props.bed = bd; a.props.bedPos = a.W(-220.5, 0.2, -49.4);
  K.against('CR', 'w', -50.45, F.bedsideTable());
  const dk = P.desk(1.2, 0.6, { drawers: false }); K.against('CR', 'e', -49.0, dk); const dx = X1 - T2 - 0.3;
  K.solid(P.chair({}), dx - 0.62, -49.0, PI / 2, 0.2);
  K.on(P.lampDesk(), dx + 0.14, 0.765, -49.45);
  const rc = P.recorderMesh(); P.restOn(a.group, rc, dx - 0.04, 0.765, -48.85, -PI / 2 - 0.3); a.props.dRec = rc; a.props.dRecPos = rc.getWorldPosition(new THREE.Vector3()).add(new THREE.Vector3(0, 0.06, 0));
  a.props.dRecIt = a.interact({ obj: rc, radius: 0.9, hitbox: [0.35, 0.22, 0.25, 0, 0.05, 0], label: () => (G.fired('dtape') ? 'Магнитофон' : 'Включить магнитофон'), can: () => !G.fired('dtape'), onUse: () => G.onChildRecorder && G.onChildRecorder() });
  K.item('child_drawing', dx - 0.05, 0.765, -49.3, -PI / 2 + 0.3);
  const rug = new THREE.Mesh(boxGeo(1.8, 0.01, 1.2, 1), mat('carpet', { color: 0xa87858 })); rug.position.set(-217.6, 0.006, -50.2); rug.receiveShadow = true; K.fx.add(rug);
  for (const [k, x, z, r] of [['blocks', -218.0, -50.0, 0.3], ['bear', -217.1, -50.5, 0.9], ['train', -217.9, -50.55, 0.0]]) K.on(P.toy(k), x, 0.011, z, r);
  K.against('CR', 's', -220.5, P.shelf(1.0, 1.6, 0.4, 3, { kind: 'empty', mat: ['woodDark', 0x8a6a48] }));
  K.against('CR', 'e', -50.9, F.wardrobe(1.0, 1.9, 0.55, 0xc8b8a0)); // the wardrobe
  K.against('CR', 'e', -46.95, F.armchair(0x7a5a48));
  for (const [z, y] of [[-49.0, 1.5], [-49.85, 1.55]]) { const ph = P.photoMesh('child'); ph.scale.setScalar(2.2); ph.rotation.order = 'YXZ'; ph.rotation.set(PI / 2, PI / 2, 0); ph.position.set(X0 + L.T / 2 + 0.004, y, z); a.add(ph); } // upright on the wall
  K.wall('CR', 'e', -47.8, 2.1, P.wallClock('23:47')); a.props.clockPos = a.W(X1 - 0.3, 2.1, -47.8);
  K.wall('CR', 'n', -220.3, 1.7, F.framedPicture(0.5, 0.38, 0));
  yield* K.doneSteps();
  // Ending A: he lies in this bed, his mother on a chair beside it, close enough to take his hand
  a.props.endA = { bed: [-220.4, -49.4], yaw: -1.66, mom: [-219.4, -48.72, -1.9], chair: [-219.21, -48.66, -1.9], mouth: [-219.5, 1.2, -48.76], meet: [-219.86, 0.82, -49.05], meetDir: [0.1, -0.15, 1] };
  a.spawn('child', WX, 0, -47.0, 0);
  a.zone([X0, -3, Z0], [X1, 4, Z1], { name: 'child-room', reverb: 'child', wet: 0.4, amb: { birds: { vol: 0.18 }, clockTick: { vol: 0.06 }, roomtone: { vol: 0.12 } }, mood: CHILD_MOOD, priority: 6 });
  yield* a.bakeSteps();
  return a;
}
