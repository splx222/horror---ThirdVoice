// Medical wing (Chapter III), level 3. The stairs come down into a short hall that opens into the nurses' station. From
// there the main corridor runs west past the observation rooms (glass), the pharmacy and the two distributor doors; side
// corridors run north and south and wind back west, to a connector that joins everything at the far end, where the lab
// door is. Loops everywhere: it is easy to lose one's way. Every room is a real room with its own purpose.
import * as THREE from 'three';
import { Area } from '../area.js';
import { Layout } from '../layout.js';
import { placer } from '../place.js';
import * as P from '../props.js';
import * as F from '../furnish.js';
import { mat, flat, boxGeo } from '../../engine/textures.js';
import { makeFigure } from '../figures.js';
import { addLever, addLocker } from '../../interaction/devices.js';

export const MED_MOOD = { fog: [0x0e1614, 0.034], ambient: [0x3c4a48, 0.95], hemi: [0x4a5c5a, 0x16201e, 0.55], bg: 0x0e1614 };
export const EMERGENCY_MOOD = { fog: [0x180806, 0.04], ambient: [0x5a2018, 0.9], hemi: [0x6a2820, 0x200806, 0.5], bg: 0x180806 };

const TW = ['tileWhite', 0xc8d0c8], DADO = ['paintGreen', 0x8fa088], CONC = ['concreteDark', 0xaab0a6], PI = Math.PI;
export const MED_CORRIDORS = ['M0', 'NS', 'M1', 'N', 'NW', 'WC', 'S', 'SW'];

export function* buildMedical(G, world) {
  const a = new Area(world, 'medical', [0, -36, 0], MED_MOOD);
  const L = new Layout(a, { h: 2.8 });
  const corr = (o = {}) => ({ kind: 'corridor', floor: 'tileFloorGreen', surface: 'tile', floorTexel: 1.5, wall: TW, wallTexel: 1.4, dado: DADO, dadoH: 1.0, style: 'medical', ...o });
  const room = (o = {}) => ({ kind: 'room', floor: 'tileFloorGreen', surface: 'tile', floorTexel: 1.5, wall: TW, wallTexel: 1.4, dado: DADO, dadoH: 1.0, style: 'medical', stuff: false, ...o });
  const tech = (o = {}) => room({ floor: 'concrete', surface: 'concrete', wall: CONC, wallTexel: 2.8, dado: null, skirt: null, style: 'concrete', ...o });

  // ---------------- rectangles (local y 0 = world -36) ----------------
  L.rect('M0', -104, -40.4, -90, -37.6, corr({ seed: 31 }));
  L.rect('NS', -114, -46, -104, -32, room({ kind: 'room', h: 3.0, style: 'medical' }));            // nurses' station hall
  L.rect('M1', -150, -40.4, -114, -37.6, corr({ seed: 32, stuff: false }));                         // main corridor (36 m sightline)
  L.rect('N', -110.3, -62, -107.7, -46, corr({ seed: 33 }));
  L.rect('NW', -150, -62, -110.3, -59.4, corr({ seed: 34 }));
  L.rect('WC', -152.6, -62, -150, -20, corr({ seed: 35 }));
  L.rect('S', -110.3, -32, -107.7, -20, corr({ seed: 36 }));
  L.rect('SW', -150, -22.6, -110.3, -20, corr({ seed: 37 }));
  L.rect('WA', -134, -59.4, -110.3, -48, room({ seed: 41, patches: 2 }));                           // ward A
  L.rect('DOC', -150, -59.4, -134, -52, room({ floor: 'linoleum', surface: 'concrete', wall: ['paintBeige', 0xc8c4b0], dado: null, skirt: ['woodDark', 0x5a4a3a], style: 'room' })); // doctors' office
  L.rect('O1', -134, -48, -124, -40.4, room({ seed: 43 }));                                         // observation 1 (silhouette)
  L.rect('O2', -150, -52, -134, -40.4, room({ seed: 44, patches: 2 }));                             // observation 2 (experiment 34)
  L.rect('PH', -124, -48, -114, -40.4, room({ seed: 45 }));                                         // pharmacy
  L.rect('D1', -124, -37.6, -114, -28, tech({ seed: 46 }));                                         // emergency distributor 1
  L.rect('STO', -134, -37.6, -124, -30, room({ seed: 47, floor: 'concrete', surface: 'concrete' }));  // storage
  L.rect('EX', -134, -30, -124, -22.6, room({ seed: 48 }));                                         // examination room
  L.rect('D2', -150, -37.6, -134, -22.6, tech({ seed: 49, wall: ['concreteDark', 0x9aa096] }));     // emergency distributor 2 (dark)
  L.rect('MG', -124, -28, -114, -22.6, room({ seed: 50, wall: ['tileWhite', 0xb8c4c4], dado: null })); // cold room
  L.rect('LIN', -114, -32, -110.3, -22.6, room({ seed: 51, floor: 'concrete', surface: 'concrete', dado: null }));  // linen
  L.rect('NL', -104, -46, -96, -40.4, room({ seed: 52, floor: 'linoleum', surface: 'concrete', wall: ['paintBeige', 0xd0ccb8], dado: null, skirt: ['woodDark', 0x5a4a3a], style: 'room' })); // nurses' lounge
  L.rect('OC', -104, -37.6, -96, -32, room({ seed: 53, floor: 'linoleum', surface: 'concrete', wall: ['paintBeige', 0xd0ccb8], dado: null, skirt: ['woodDark', 0x5a4a3a], style: 'room' })); // on-call room
  L.rect('LP', -162, -40.4, -152.6, -37.6, corr({ seed: 54, floor: 'concrete', surface: 'concrete', wall: 'concreteDark', dado: null, style: 'concrete', stuff: false, ceil: 'concreteDark' }));
  L.rect('LS', -174, -40.4, -162, -37.6, { kind: 'room', y: -6, h: 8.8, floor: 'concrete', wall: 'concreteDark', ceil: 'concreteDark', stairs: { y0: -6, y1: 0, axis: 'x', steps: 18 } });

  // ---------------- links ----------------
  L.open('M0', null, { edge: 'e', h: 2.8 });                // the admin stairs come down here
  L.open('NS', 'M0'); L.open('NS', 'M1'); L.open('NS', 'N'); L.open('NS', 'S');
  L.open('N', 'NW'); L.open('S', 'SW'); L.open('NW', 'WC'); L.open('M1', 'WC'); L.open('SW', 'WC');
  const wood = { mat: 'woodDark', tint: 0xcfd8cc };
  L.glass('M1', 'O1', { at: -130, w: 2.4, y: 0.9, h: 1.3 });
  L.door('M1', 'O1', { at: -125.6, name: 'o1', door: { ...wood, locked: true }, sign: ['OBSERVATION 1'] });
  L.door('M1', 'O2', { at: -139, name: 'o2', door: wood, sign: ['OBSERVATION 2'] });
  L.glass('O2', 'O1', { at: -44.4, w: 1.6, y: 0.9, h: 1.1 });
  L.door('M1', 'PH', { at: -119, name: 'ph', door: wood, sign: ['PHARMACY'] });
  L.glass('NS', 'PH', { at: -43.2, w: 1.2, y: 0.95, h: 0.9 });
  L.door('M1', 'D1', { at: -118, name: 'd1', door: { mat: 'woodDark', tint: 0xbfc8bc }, sign: ['DISTRIBUTOR 1'] });
  L.door('M1', 'STO', { at: -129, name: 'sto', door: wood, sign: ['STORAGE'] });
  L.door('M1', 'D2', { at: -142, name: 'd2', door: { mat: 'woodDark', tint: 0xbfc8bc }, sign: ['DISTRIBUTOR 2'] });
  L.door('NW', 'WA', { at: -122, name: 'wa', door: wood, sign: ['WARD A'] });
  L.door('N', 'WA', { at: -54, name: 'wa2', door: wood, sign: ['WARD A'] });
  L.door('NW', 'DOC', { at: -142, door: wood, sign: ['DOCTORS'] });
  L.door('SW', 'EX', { at: -129, name: 'ex', door: wood, sign: ['EXAM 2'] });
  L.door('SW', 'MG', { at: -119, door: { metal: true, tint: 0xb8c4c4 }, sign: ['COLD ROOM'] });
  L.door('S', 'LIN', { at: -27, door: wood, sign: ['LINEN'] });
  L.door('NS', 'NL', { at: -43.2, door: wood, sign: ['STAFF LOUNGE'] });
  L.door('NS', 'OC', { at: -35, door: wood, sign: ['ON CALL'] });
  L.door('WC', 'LP', { at: -39, w: 1.2, name: 'lab', door: { metal: true, tint: 0x8a9088, locked: true }, sign: ['LABS — LEVEL 4', 'AUTHORIZED ONLY'] });
  L.open('LP', 'LS'); L.open('LS', null, { edge: 'w', h: 2.8 });  // down to the archive
  yield* L.buildSteps();
  a.spawn('landing', -93, 0, -39, PI / 2); a.spawn('corridor', -100, 0, -39, PI / 2); a.spawn('eastEnd', -98, 0, -39, PI * 1.5); a.spawn('labStairs', -156, 0, -39, PI / 2);

  // ---------------- lights ----------------
  const cold = { color: 0xdfece4, glowColor: 0xeaf4ee };
  const fix = (id, x, z, o = {}) => { const r = L.by[id]; return a.fixture(x, z, { y: r.y + r.h - 0.056, dir: o.dir ?? 'x', intensity: o.i ?? 3.0, range: o.range ?? 9.5, flicker: o.f ?? 'none', len: o.len ?? 1.25, on: o.on, ...(o.warm ? {} : cold) }); };
  const mL = [fix('M0', -97, -39), fix('NS', -109, -42, { f: 'slow' }), fix('NS', -109, -35.5), fix('M1', -118, -39, { f: 'bad' }), fix('M1', -126, -39), fix('M1', -134, -39, { f: 'dying' }), fix('M1', -142, -39), fix('M1', -148, -39, { f: 'bad' }),
    fix('N', -109, -51, { dir: 'z' }), fix('N', -109, -59, { dir: 'z', f: 'bad' }), fix('NW', -118, -60.7, { f: 'slow' }), fix('NW', -130, -60.7), fix('NW', -143, -60.7, { f: 'dying' }),
    fix('WC', -151.3, -56, { dir: 'z' }), fix('WC', -151.3, -46, { dir: 'z', f: 'bad' }), fix('WC', -151.3, -31, { dir: 'z' }), fix('WC', -151.3, -24, { dir: 'z', f: 'slow' }),
    fix('S', -109, -26, { dir: 'z', f: 'bad' }), fix('SW', -118, -21.3), fix('SW', -131, -21.3, { f: 'bad' }), fix('SW', -143, -21.3)];
  a.props.mLamps = mL;
  fix('WA', -128, -53.7, { f: 'dying', i: 2.6 }); fix('WA', -117, -53.7, { i: 2.6 }); fix('DOC', -142, -55.7, { i: 2.2, warm: true });
  a.props.o1Lamp = fix('O1', -129, -44.5, { i: 2.8, range: 8 }); a.props.o2Lamp = fix('O2', -142, -46.2, { f: 'bad', i: 2.6 });
  fix('PH', -119, -44.2, { f: 'slow', i: 2.4 }); fix('STO', -129, -33.8, { f: 'bad', i: 2.2 }); fix('EX', -129, -26.3, { i: 2.4 });
  fix('MG', -119, -25.3, { f: 'dying', i: 1.8 }); fix('LIN', -112.2, -27.3, { dir: 'z', i: 1.8 }); fix('NL', -100, -43.2, { i: 2.2, warm: true }); fix('OC', -100, -34.8, { f: 'bad', i: 1.8, warm: true });
  a.props.d1Lamp = fix('D1', -119, -32.8, { len: 1.0, f: 'dying', i: 2.2, range: 8 });
  a.props.d2Lamp = fix('D2', -142, -30.1, { len: 1.0, i: 2.2, range: 8, on: false }); a.props.d2Lamp.setOn(false);
  a.props.labLamps = [fix('LP', -157, -39, { len: 1.0, f: 'bad', i: 2.6, on: false }), fix('LS', -168, -39, { len: 1.0, f: 'slow', i: 2.6, on: false })];
  for (const l of a.props.labLamps) l.setOn(false);

  // ---------------- furniture ----------------
  const K = placer(G, a);
  for (const fn of [fNurses, fWard, fDoctors, fObs1, fObs2, fPharmacy, fD1, fD2, fStorage, fExam, fCold, fLinen, fLounge, fOnCall, fCorridors]) { fn(G, a, K, L); yield; }
  yield* K.doneSteps(); yield* L.dressSteps();

  // ---------------- story hooks ----------------
  const D = (n) => L.named[n].doorObj;
  Object.assign(a.props, { o1Door: D('o1'), o2Door: D('o2'), d1Door: D('d1'), d2Door: D('d2'), storDoor: D('sto'), wardDoor: D('wa'), examDoor: D('ex'), labDoor: D('lab') });
  a.props.labDoor.onLockedUse = () => G.sub(powered(G, 1) && powered(G, 2) ? 'Не открывается. Замок под током, но что-то держит дверь.' : !powered(G, 1) && !powered(G, 2) ? 'Дверь обесточена. Нужно вернуть питание обоих аварийных распределителей.' : 'Дверь обесточена. Нужно вернуть питание второго аварийного распределителя.', null, 3.4);
  a.props.selfDoors = [{ door: D('sto'), pt: a.W(-129, 1, -37.6) }, { door: D('ex'), pt: a.W(-129, 1, -22.6) }];
  a.props.silGlass = a.W(-130, 1.45, -40.4); a.props.silStart = [-129.4, -43.2]; a.props.silNear = [-130.1, -41.1]; a.props.silWalk = [[-127.0, -44.6], [-132.6, -43.2]];
  a.props.d2DoorPt = a.W(-142, 1.1, -37.6); a.props.breathPt = a.W(-146.8, 1.1, -27.6);
  a.props.d1Center = a.W(-119, 0.1, -32.5); a.props.d2Center = a.W(-142, 0.1, -30.5);
  a.props.corridors = MED_CORRIDORS;
  // PA loudspeakers along the corridors: announcements come from the one nearest the player
  a.props.paSpeakers = [];
  for (const [id, e, s] of [['NS', 'n', -106], ['M1', 's', -135.5], ['M1', 's', -122], ['NW', 's', -128], ['SW', 's', -137], ['WC', 'e', -48], ['WC', 'e', -30], ['N', 'e', -58], ['S', 'e', -24], ['M0', 's', -96]]) {
    const sp = P.speakerBox(); K.wall(id, e, s, 2.45, sp); a.props.paSpeakers.push(sp.getWorldPosition(new THREE.Vector3()).add(new THREE.Vector3(0, -0.1, 0)));
  }
  a.props.paSpeaker = true;

  // ---------------- zones ----------------
  for (const r of L.R) {
    const cor = r.kind === 'corridor', techR = r.id === 'D1' || r.id === 'D2';
    const amb = r.stairs ? { roomtone: { vol: 0.4 }, drone: { vol: 0.2 } } : cor ? { roomtone: { vol: 0.35 }, ventilation: { vol: 0.2 }, drone: { vol: 0.07 } } : r.id === 'D2' ? { drone: { vol: 0.25 }, roomtone: { vol: 0.2 } } : techR ? { roomtone: { vol: 0.4 }, hum: { vol: 0.12 } } : r.id === 'O2' ? { roomtone: { vol: 0.5 }, tapeHiss: { vol: 0.02 } } : { roomtone: { vol: 0.45 }, ventilation: { vol: 0.08, lp: 600 } };
    a.zone([r.x0, r.stairs ? -8 : r.y - 3, r.z0], [r.x1, r.y + r.h + 1.2, r.z1], { name: 'med-' + r.id, reverb: r.stairs ? 'lab' : cor ? 'tile' : techR ? 'room' : r.id === 'NS' ? 'tile' : 'small', wet: cor ? 0.6 : 0.5, amb, mood: MED_MOOD, priority: cor ? 1 : 4 });
  }
  // whatever the scene (a resumed save, a skipped beat), the archive at the bottom of the lab stairs is drawn as soon as the
  // player is in the lab passage or on the stairs: the stairwell never ends in a void. (It is built in the background at start.)
  a.onUpdate(() => {
    const p = G.player.pos; if (Math.abs(p.y - a.origin.y) > 9) return;
    const onStairs = (a.inRect && a.inRect(['LP', 'LS'], p, 9)) || (p.x < a.origin.x - 156 && Math.abs(p.z - (a.origin.z - 39)) < 5);
    if (!onStairs) return; const arc = G.world.areas.archive;
    if (!arc || !G.world.isActive(arc)) { try { G.world.addVisible('archive'); } catch (e) { console.error(e); } }
  });
  yield* a.bakeSteps();
  return a;
}

// ======================================================================================================================
const bedAt = (K, x, z, ry, sheet = true) => { const b = P.bed('hospital'); K.solid(b, x, z, ry, 0.2); if (sheet) { const s = new THREE.Mesh(boxGeo(0.92, 0.02, 1.2, 1), mat('bed', { color: 0xd8dcd4 })); s.position.set(0, 0.731, 0.3); b.add(s); } return b; };
const transformer = () => { // oil-cooled transformer: a dark steel body, cooling fins on both sides, insulators, a plate
  const g = new THREE.Group(); const m = mat('metalDark', { color: 0x4a5448 }), fm = mat('metalDark', { color: 0x3a423a });
  const bx = (w, h, d, x, y, z, mm) => { const q = new THREE.Mesh(boxGeo(w, h, d, 1), mm); q.position.set(x, y, z); q.castShadow = true; q.receiveShadow = true; g.add(q); };
  bx(1.3, 0.08, 0.9, 0, 0.04, 0, fm); bx(1.1, 1.5, 0.7, 0, 0.83, 0, m); bx(1.16, 0.06, 0.76, 0, 1.61, 0, fm);
  for (let i = 0; i < 6; i++) for (const s of [-1, 1]) bx(0.02, 1.2, 0.08, -0.45 + i * 0.18, 0.8, s * 0.39, fm);
  for (const x of [-0.35, 0, 0.35]) { const c = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.05, 0.22, 6), mat('plastic', { color: 0x6a4a30 })); c.position.set(x, 1.75, 0); g.add(c); }
  const pl = P.signPlate(['DANGER', '13.8 kV'], 0.3, 0.16, { bg: '#c8b030', fg: '#201800', size: 16, pw: 128 }); pl.position.set(0, 1.1, 0.447); g.add(pl);
  return g;
};
const trayOf = () => { const g = new THREE.Group(); const t = new THREE.Mesh(boxGeo(0.4, 0.015, 0.28, 1), mat('metal', { color: 0xc8ccc4 })); t.position.y = 0.0075; g.add(t); for (const [dx, c] of [[-0.1, 0xcfd2cc], [0.0, 0xb8bcb4], [0.1, 0xd8d8d0]]) { const k = new THREE.Mesh(boxGeo(0.14, 0.01, 0.02, 1), mat('metal', { color: c })); k.position.set(dx, 0.02, 0); k.rotation.y = dx * 3; g.add(k); } return g; };

function fNurses(G, a, K, L) {
  // the nurses' station: an L-shaped counter in the middle of the hall, files, a dead monitor, the station clock
  const ct = new THREE.Group(); const m = mat('wood', { color: 0xb8b0a0 }), mt = mat('plastic', { color: 0xd8d4c8 });
  const bx = (w, h, d, x, y, z, mm) => { const q = new THREE.Mesh(boxGeo(w, h, d, 1), mm); q.position.set(x, y, z); q.castShadow = true; q.receiveShadow = true; ct.add(q); };
  bx(0.5, 1.05, 2.6, 0, 0.525, 0, m); bx(0.62, 0.04, 2.7, 0.04, 1.07, 0, mt); bx(0.4, 0.03, 2.2, -0.45, 0.74, 0, mat('wood', { color: 0x9a8a78 })); // counter facing east, a desk shelf behind it
  for (const z of [-1.0, 1.0]) bx(0.04, 0.725, 0.04, -0.62, 0.3625, z, mat('metalDark', { color: 0x444444 }));
  K.put(ct, -111.6, -35.4, 0); K.col(-111.68, -35.4, 0.84, 2.7, 1.1, 0, 0.3);
  K.on(P.crtMonitor({ s: 0.8 }), -111.62, 1.09, -36.15, -PI / 2); K.on(F.paperPile(6, 3), -111.6, 1.09, -35.1, 0.2); K.on(F.mug(0xe0d8c8), -111.55, 1.09, -34.5);
  K.on(P.phoneProp(), -111.6, 1.09, -35.65, -PI / 2 + 0.3);
  K.solid(P.officeChair({}), -112.75, -35.4, PI / 2);
  K.cabinetAgainst('NS', 'w', -35.0, { n: 4, color: 0xa8b4aa }); K.cabinetAgainst('NS', 'w', -34.45, { n: 4, color: 0x9aa89c });
  K.against('NS', 'e', -44.5, F.waterCooler()); K.against('NS', 'w', -33.4, F.trashBin(true, 21));
  K.wall('NS', 'n', -112.5, 2.3, P.wallClock('23:47')); K.wall('NS', 'w', -37.0, 1.7, F.noticeBoard(1.0, 0.7, 31));
  K.wall('NS', 'n', -105.2, 1.7, F.poster(['STATION 09', 'MEDICAL — LEVEL 3', '', 'WARD A      ↑', 'OBSERVATION ←', 'LABS        ←', 'LINEN       ↓'], 0.7, 0.9, { bg: '#d8d8c8', fg: '#1a2a24' }));
  K.solid(P.wheelchair(), -105.4, -33.4, 2.6);
}
function fWard(G, a, K, L) {
  // six beds in two rows with bedside tables, a privacy screen, IV stands; the supply cabinet with the fuse in a drawer
  for (const [i, x] of [-132.0, -128.4, -124.8].entries()) { bedAt(K, x, -57.95, 0, i !== 1); bedAt(K, x + 0.4, -49.45, PI, i !== 2);
    const t1 = F.bedsideTable(); K.solid(t1, x + 1.05, -58.85, 0, 0.3); const t2 = F.bedsideTable(); K.solid(t2, x + 1.45, -48.55, PI, 0.3); }
  K.put(F.ivStand(), -126.6, -57.4, 0.4); K.put(F.ivStand(), -120.8, -50.6, 1.2);
  K.put(F.privacyScreen(1.8), -128.8, -55.6, 0.2);
  K.solid(P.wheelchair(), -116.0, -50.4, 0.8);
  const c = K.cabinetAgainst('WA', 'e', -56.6, { n: 3, color: 0xa8b4aa }); a.props.fuseIt = K.itemIn(c.drawers[1], 'fuse', 0.0, -0.12, 0.3); a.props.fusePos = c.group.getWorldPosition(new THREE.Vector3()).setY(a.origin.y + 1.0);
  K.cabinetAgainst('WA', 'e', -56.05, { n: 3, color: 0x9aa89c });
  const tb = P.table(0.8, 0.5, 0.8, ['metal', 0xc8cfc8]); K.against('WA', 'e', -51.2, tb); K.on(trayOf(), -110.3 - L.T / 2 - L.DT - 0.28, tb.userData.top, -51.2, PI / 2);
  K.wall('WA', 'n', -116.0, 1.65, F.medCabinet()); K.wall('WA', 's', -133.0 + 0.5, 1.6, F.noticeBoard(0.8, 0.6, 41));
  K.against('WA', 'w', -53.7, F.trashBin(false, 23));
}
function fDoctors(G, a, K, L) {
  const d = K.desk(-145.5, -55.6, PI / 2, 1.6, 0.75, { live: false }); K.on(F.typewriter(), -145.5, 0.765, -55.4, PI / 2); K.on(F.scatteredFolders(4, 9, 0.3), -145.45, 0.765, -56.1);
  K.solid(P.officeChair({}), -144.5, -55.6, -PI / 2);
  for (let i = 0; i < 3; i++) K.cabinetAgainst('DOC', 'w', -57.8 + i * 0.53, { n: 4, color: 0x8f9a8a, live: i === 1 });
  K.against('DOC', 's', -138.0, P.shelf(1.8, 2.1, 0.4, 5, { kind: 'binders', fill: 0.7, seed: 51 }));
  K.against('DOC', 'e', -54.0, F.metalCabinet(0.9, 1.9, 0.45, 0xb8bcb4)); K.solid(F.coatRack(true), -135.0, -58.7);
  K.wall('DOC', 'n', -138.5, 1.7, F.framedPicture(0.6, 0.45, 3)); K.wall('DOC', 's', -145.0, 1.75, F.noticeBoard(0.9, 0.6, 52));
}
function fObs1(G, a, K, L) {
  // the room seen through the glass: a desk with a chair (it will fall), a second chair, a dead monitor, the mirror
  const dk = P.desk(1.4, 0.6, { drawers: false }); K.against('O1', 'n', -129.5, dk); K.on(P.crtMonitor({ s: 0.8 }), -129.8, 0.765, -47.55, 0);
  K.solid(P.chair({}), -129.2, -46.6, PI, 0.2);
  const ch = P.chair({}); K.put(ch, -126.2, -45.6, 1.0, 0, a.group); a.props.o1Chair = ch; a.props.o1ChairPos = ch.getWorldPosition(new THREE.Vector3()).setY(a.origin.y + 0.4);
  const sil = makeFigure('echo-first', { dark: true, pose: 'stand' }); sil.userData.rig.breath = 0; sil.position.set(-129.4, 0, -43.2); sil.visible = false; a.add(sil); a.props.silhouette = sil;
  K.wall('O1', 'e', -44.0, 1.5, P.mirror(0.9, 0.7, false));
}
function fObs2(G, a, K, L) {
  // the recording table with the reel recorder (Experiment 34), a monitor on a cart, the lab tape on the shelf
  const t = P.table(1.6, 0.7, 0.76, ['metal', 0xbcc4bc]); K.solid(t, -142.0, -47.6, 0, 0.3); const tt = t.userData.top;
  K.solid(P.chair({}), -142.0, -46.6, PI, 0.2);
  const rc = P.recorderMesh(); P.restOn(a.group, rc, -142.4, tt, -47.6, 0);
  P.restOn(a.group, G.itemsSys.makeMesh(G.itemsSys.defOf('EXP34')), -141.6, tt, -47.5, 0.5); // the reel's box, beside the recorder
  a.props.recIt = a.interact({ obj: rc, radius: 0.9, hitbox: [0.4, 0.25, 0.3, 0, 0.05, 0], label: () => (G.fired('exp34') ? 'Магнитофон: запись окончена' : 'Включить запись: ЭКСПЕРИМЕНТ №34'), can: () => !G.fired('exp34'), onUse: () => G.onRecorderUse && G.onRecorderUse() });
  a.props.recPos = rc.getWorldPosition(new THREE.Vector3()).add(new THREE.Vector3(0, 0.05, 0));
  const tb2 = P.table(1.2, 0.6, 0.76, ['metal', 0xbcc4bc]); K.against('O2', 'w', -46.6, tb2); const tv = P.crtMonitor({ s: 1.2 }); P.restOn(a.group, tv, -150 + L.T / 2 + L.DT + 0.33, tb2.userData.top, -46.6, PI / 2); a.props.o2Monitor = tv;
  const sh = P.shelf(1.6, 2.0, 0.4, 4, { kind: 'binders', fill: 0.5, seed: 61 }); K.against('O2', 'n', -137.0, sh);
  K.item('SCI1', -142.68, tt, -47.86, 0.2);
  K.wall('O2', 'n', -147.5, 1.7, P.signPlate(['OBSERVATION 2', 'EXPERIMENT 34'], 0.7, 0.24, { bg: '#c8c4a8', size: 14, pw: 256 }));
  K.against('O2', 's', -147.5, F.trashBin(true, 29));
}
function fPharmacy(G, a, K, L) {
  // shelves of jars and boxes behind the dispensing window, a counter, the drug cabinet
  for (const x of [-122.8, -120.8]) K.against('PH', 'n', x, P.shelf(1.8, 2.1, 0.4, 5, { kind: 'jars', fill: 0.8, seed: Math.round(-x * 7) }));
  K.against('PH', 'w', -45.6, P.shelf(1.6, 2.1, 0.4, 5, { kind: 'boxes', fill: 0.6, seed: 71 }));
  const ct = P.table(1.3, 0.55, 0.9, ['wood', 0xb8b0a0]); K.against('PH', 'e', -43.2, ct); // under the window
  K.on(F.paperPile(3, 5), -114 - L.T / 2 - L.DT - 0.3, ct.userData.top, -42.9, 0.3);
  K.wall('PH', 'e', -46.6, 1.7, F.medCabinet()); K.against('PH', 'e', -41.4, F.trashBin(true, 31));
}
// A distributor can be switched on whenever the player finds it, even before Scene 9 asks for it: the power is recorded at
// once (and saved), and Scene 9's consequences (lamps, PA, pulses) play now if it is running, or as soon as it begins.
function powerOn(G, n) {
  G.state.power = G.state.power || {}; if (G.state.power['d' + n] && G.fired('d' + n)) return;
  G.state.power['d' + n] = true; G.fire('d' + n); G.model.noise = (G.model.noise || 0) + 2; G.save && G.save();
  if (G.onDistributor) G.onDistributor(n);
}
const powered = (G, n) => !!((G.state.power && G.state.power['d' + n]) || G.fired('d' + n));
function fD1(G, a, K, L) {
  // emergency distributor 1: the switch panel with the empty fuse socket, breaker boxes, conduit, spares; needs the fuse
  const zf = -28 - L.T / 2;
  const pnl = P.bigPanel(); K.wall('D1', 's', -119.0, 1.35, pnl, { parent: a.group }); a.props.d1Panel = pnl;
  K.wall('D1', 's', -119.0, 1.98, P.signPlate(['EMERGENCY DISTRIBUTOR 1', 'MEDICAL WING'], 1.0, 0.24, { bg: '#c8b030', fg: '#201800', size: 14, pw: 256 }));
  const pf = zf - 0.3015; const sock = new THREE.Mesh(boxGeo(0.12, 0.12, 0.05, 1), mat('black')); sock.position.set(-118.55, 1.2, pf - 0.005); a.group.add(sock); a.props.d1Socket = sock;
  const fsh = G.itemsSys.makeMesh(G.itemsSys.defOf('fuse')); fsh.position.set(-118.55, 1.2, pf - 0.045); fsh.visible = powered(G, 1) || G.fired('fuseIn'); a.group.add(fsh); a.props.d1FuseVis = fsh;
  a.props.d1Lever = addLever(a, { x: -119.4, y: 1.0, z: pf - 0.05, ry: PI, label: () => (G.has('fuse') || G.state.fired.fuseIn ? 'Рубильник распределителя 1' : 'Рубильник (нет предохранителя)'), color: 0xc03828,
    canUse: () => { if (!G.has('fuse') && !G.fired('fuseIn')) return false; if (!G.fired('fuseIn')) { G.fire('fuseIn'); a.props.d1FuseVis.visible = true; G.audio.play('click', { vol: 0.6, pos: a.W(-118.55, 1.2, pf - 0.05) }); } return true; },
    onDenied: () => G.sub('Гнездо предохранителя пусто.', null, 2.6), once: true, thrown: powered(G, 1), onThrow: () => powerOn(G, 1) });
  if (powered(G, 1)) a.props.d1Lever.it.enabled = false; // a resumed game: already on
  for (const x of [-122.6, -121.8]) K.wall('D1', 's', x, 1.5, P.breakerBox());
  K.wall('D1', 'e', -33.0, 1.6, P.signPlate(['DANGER', 'HIGH VOLTAGE'], 0.5, 0.3, { bg: '#c8b030', fg: '#201800', size: 18, pw: 128, stripes: '#201800' }));
  K.against('D1', 'w', -33.5, F.metalCabinet(0.9, 2.0, 0.6, 0x5a6058, 'parts')); K.against('D1', 'w', -31.8, P.shelf(1.4, 1.9, 0.4, 4, { kind: 'parts', fill: 0.7, seed: 81 }));
  for (let i = 0; i < 3; i++) { const pp = P.pipe(9.4, 'x', 0.035, ['metalDark', 0x5a5e58]); pp.position.set(-119, 2.42 - i * 0.1, zf - 0.06); K.fx.add(pp); }
  for (const x of [-122.5, -115.5]) a.box(x, 2.32, zf - 0.035, 0.04, 0.34, 0.07, ['metalDark', 0x555a50], { cast: false }); // brackets
  K.solid(F.cableReel(), -115.6, -35.5, 0.3, 0.3);
}
function fD2(G, a, K, L) {
  // emergency distributor 2 (dark; something breathes in here): the panel on the far wall, transformer cabinets, a locker to hide in
  const zf = -22.6 - L.T / 2;
  const pnl = P.bigPanel(); K.wall('D2', 's', -142.5, 1.35, pnl, { parent: a.group });
  K.wall('D2', 's', -142.5, 1.98, P.signPlate(['EMERGENCY DISTRIBUTOR 2', 'LAB ACCESS'], 1.0, 0.24, { bg: '#c8b030', fg: '#201800', size: 14, pw: 256 }));
  a.props.d2Lever = addLever(a, { x: -143.0, y: 1.0, z: zf - 0.3015 - 0.05, ry: PI, label: 'Рубильник распределителя 2', color: 0xc03828, once: true, thrown: powered(G, 2), onThrow: () => powerOn(G, 2) });
  if (powered(G, 2)) a.props.d2Lever.it.enabled = false;
  for (const x of [-139.4, -138.6]) K.wall('D2', 's', x, 1.5, P.breakerBox());
  for (const z of [-34.0, -32.9, -31.8]) K.against('D2', 'w', z, F.metalCabinet(1.0, 2.1, 0.7, 0x4a504a, 'parts'));
  K.against('D2', 'e', -33.5, P.shelf(1.6, 1.9, 0.4, 4, { kind: 'parts', fill: 0.6, seed: 91 }));
  const tbl = P.table(1.2, 0.6, 0.76, ['metal', 0x9aa098]); K.solid(tbl, -138.0, -28.2, 0, 0.3); K.on(F.toolbox(), -138.2, tbl.userData.top, -28.2, 0.2);
  K.solid(P.wheelchair(), -146.6, -26.4, 2.2);
  const lk = addLocker(a, { x: -134 - L.T / 2 - 0.256, z: -25.5, ry: -PI / 2, hide: true, id: 'locker-d2', color: 0x6a7a70 }); a.props.d2Locker = lk;
  for (let i = 0; i < 3; i++) { const pp = P.pipe(12, 'x', 0.05, ['metalDark', 0x5a5e58]); pp.position.set(-142, 2.45 - i * 0.12, zf - 0.07); K.fx.add(pp); }
  for (const x of [-146.5, -142, -137.5]) a.box(x, 2.33, zf - 0.035, 0.04, 0.34, 0.07, ['metalDark', 0x555a50], { cast: false }); // brackets
  for (const x of [-145.2, -142.4]) K.solid(transformer(), x, -30.0, 0, 0.8);
  K.solid(F.crate(0.7, 13), -136.0, -36.6, 0.3); K.solid(F.crate(0.6, 14), -136.1, -35.8, 0.7);
}
function fStorage(G, a, K, L) {
  // wheelchairs parked in a row, folded linen, oxygen tanks
  for (let i = 0; i < 4; i++) K.solid(P.wheelchair(), -132.6 + i * 0.95, -30.8, 0.1 * i, 0.3);
  K.against('STO', 'w', -34.6, P.shelf(1.8, 2.1, 0.45, 5, { kind: 'linen', fill: 0.7, seed: 101 }));
  K.against('STO', 'e', -33.6, P.shelf(1.8, 2.1, 0.45, 5, { kind: 'boxes', fill: 0.6, seed: 102 }));
  K.solid(F.oxygenTank(), -126.0, -36.2, 0.4); K.solid(F.oxygenTank(), -125.4, -36.6, 1.1);
}
function fExam(G, a, K, L) {
  const b = P.bed('hospital'); K.solid(b, -129.0, -26.3, PI / 2, 0.2);
  K.solid(F.ivStand(), -130.4, -25.0, 0.3); K.wall('EX', 'w', -26.3, 1.65, F.medCabinet()); K.against('EX', 'n', -126.0, F.sink(null));
  const t = P.table(0.8, 0.5, 0.82, ['metal', 0xc8cfc8]); K.solid(t, -127.0, -27.8, 0.2, 0.2); K.on(trayOf(), -127.0, t.userData.top, -27.8, 0.4);
  K.solid(P.chair({}), -131.8, -28.6, 0.7, 0.2); K.against('EX', 'e', -24.4, F.trashBin(false, 41));
}
function fCold(G, a, K, L) {
  // the cold room: covered shapes on two gurneys, a steel cabinet
  for (const [x, z] of [[-121.0, -25.6], [-117.2, -25.2]]) { const b = P.bed('hospital'); K.solid(b, x, z, PI / 2 + 0.1, 0.2); const sh = new THREE.Mesh(boxGeo(0.7, 0.18, 1.7, 1), mat('bed', { color: 0xc8ccc4 })); sh.position.set(0, 0.81, 0.05); b.add(sh); }
  K.against('MG', 'n', -116.0, F.metalCabinet(1.2, 1.9, 0.6, 0xb8c0c0, 'linen'));
}
function fLinen(G, a, K, L) { K.against('LIN', 'w', -27.3, P.shelf(1.8, 2.1, 0.45, 5, { kind: 'linen', fill: 0.8, seed: 111 })); K.solid(F.cart({ load: 'linen' }), -112.3, -24.2, PI / 2); }
function fLounge(G, a, K, L) {
  const t = P.table(1.0, 0.7, 0.74, ['wood', 0xa89880]); K.solid(t, -100.6, -43.4, 0, 0.3); K.on(F.mug(0xb04030), -100.8, t.userData.top, -43.5); K.on(F.ashtray(), -100.3, t.userData.top, -43.2);
  K.solid(P.chair({}), -101.6, -43.3, PI / 2, 0.2); K.solid(P.chair({ fallen: 1.2 }), -99.2, -44.4, 0.4, 0.2);
  K.against('NL', 'n', -98.4, F.armchair(0x5a6a5a)); K.against('NL', 'e', -43.2, F.vending()); K.wall('NL', 's', -100.0, 1.6, F.noticeBoard(1.0, 0.7, 121));
}
function fOnCall(G, a, K, L) {
  const b = P.bed('hospital'); K.against('OC', 'e', -35.2, b); K.against('OC', 's', -101.0, F.bedsideTable());
  K.against('OC', 'n', -102.4, F.metalCabinet(0.6, 1.9, 0.5, 0x6f8a78, 'linen', { single: true })); K.solid(P.chair({ fallen: 1.4 }), -101.8, -35.0, 0.6, 0.2);
}
function fCorridors(G, a, K, L) {
  // a stray wheelchair at the east end of the main corridor (it will roll), a gurney, carts; signs on the walls
  const roll = P.wheelchair(); K.put(roll, -116.6, -38.6, PI * 0.5, 0, a.group); a.props.rollChair = roll; a.props.rollFrom = -116.6; a.props.rollTo = -123.4;
  K.solid(P.bed('hospital'), -134.5, -38.27, PI / 2, 0.1); // a gurney pushed against the wall
  K.solid(F.cart({ load: 'linen', seed: 6 }), -151.3, -51.0, PI / 2); K.solid(F.cart({ load: 'tools', seed: 7 }), -136.0, -21.4, 0.1);
  K.solid(P.wheelchair(), -109.0, -57.0, 0.4);
  K.wall('M0', 'n', -97.0, 1.8, P.signPlate(['LEVEL 3', 'MEDICAL WING'], 0.9, 0.3, { bg: '#c0c8b8', size: 15, pw: 256 }));
  K.wall('M1', 's', -148.0, 1.8, P.signPlate(['LABS — LEVEL 4', '← AUTHORIZED ONLY'], 0.9, 0.3, { bg: '#c0c8b8', size: 15, pw: 256 }));
  K.wall('NW', 's', -112.6, 1.8, P.signPlate(['WARD A', 'DOCTORS ←'], 0.7, 0.26, { bg: '#c0c8b8', size: 15, pw: 256 }));
  K.wall('SW', 'n', -113.0, 1.8, P.signPlate(['EXAM 2  ←', 'COLD ROOM'], 0.7, 0.26, { bg: '#c0c8b8', size: 15, pw: 256 }));
  const pm = mat('paper');
  K.scraps(-150, -40.1, -115, -37.9, 10, 31, pm); K.scraps(-149.6, -61.6, -111, -59.8, 8, 32, pm); K.scraps(-149.6, -22.3, -111, -20.4, 8, 33, pm); K.scraps(-152.2, -61, -150.4, -21, 10, 34, pm);
  K.put(F.fallenTile(2.8, 13), -151.3, -27.0); K.put(F.fallenTile(2.8, 14), -127.0, -60.7, 0.4);
}
