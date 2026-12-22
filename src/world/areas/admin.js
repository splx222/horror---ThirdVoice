// Administrative wing (Chapter II), level 2. Out of the freight elevator into a lobby with a guard window; from there a
// short corridor leads into a ring of corridors around the director's suite, the locker room and the records room, with a
// break room / telephone exchange loop on the east side. Dead end in the north-west: STAFF ONLY. After the phone call that
// wall is gone and a long winding service corridor (turn after turn) leads to the stairs down to the medical wing.
// Every room has a purpose and is furnished for it; drawers, lockers and bins are real containers.
import * as THREE from 'three';
import { Area } from '../area.js';
import { Layout } from '../layout.js';
import { placer } from '../place.js';
import * as P from '../props.js';
import * as F from '../furnish.js';
import { flat, boxGeo, mat } from '../../engine/textures.js';
import { buildCabin } from '../cabin.js';
import { addLocker, addPhone } from '../../interaction/devices.js';

export const ADMIN_MOOD = { fog: [0x0c120e, 0.045], ambient: [0x30382c, 0.95], hemi: [0x3a4a3c, 0x14180e, 0.55], bg: 0x0c120e };

const GREEN = ['paintGreen', 0xc8d0c0], DADO = ['paintGreen', 0x8a9e86], BEIGE = ['paintBeige', 0xd0c8b0], SKIRT = ['woodDark', 0x5a4a3a], TILEW = ['tileWhite', 0xd0d4c8];
const PI = Math.PI;

export function* buildAdmin(G, world) {
  const a = new Area(world, 'admin', [0, -30, 0], ADMIN_MOOD);
  const L = new Layout(a, { h: 2.8 });
  const corr = (o = {}) => ({ kind: 'corridor', floor: 'linoleum', wall: GREEN, dado: DADO, style: 'admin', ...o });
  const room = (o = {}) => ({ kind: 'room', floor: 'linoleum', wall: BEIGE, skirt: SKIRT, style: 'room', stuff: false, ...o });
  const svc = (o = {}) => corr({ wall: 'concrete', dado: ['concreteDark', 0x8a8a82], floor: 'concrete', style: 'concrete', density: 1.4, ...o });

  // ---------------- rectangles (wall centre lines; local y 0 = world -30) ----------------
  L.rect('L', 2, -44, 12, -33, room({ h: 3.0, floor: 'tileCheck', dado: DADO, skirt: null, dadoH: 1.0, style: 'admin' }));            // lobby
  L.rect('SEC', 2, -50, 8, -44, room({ wall: GREEN }));                                                                                // security office
  L.rect('ST', 5, -33, 9, -29, room({ dress: false, floor: 'concrete', wall: 'concrete', skirt: null }));                               // stairwell B (locked)
  L.rect('A', -10, -41.3, 2, -38.7, corr({ seed: 3, stuff: false }));
  L.rect('M', -8, -38.7, -1, -31, room({ wall: GREEN }));                                                                              // mail / copy room
  L.rect('BR', -6, -50, 2, -41.3, room({ wall: ['paintBeige', 0xd8d0b8] }));                                                           // break room
  L.rect('WC', -10, -50, -6, -41.3, room({ floor: 'tileFloorGreen', surface: 'tile', wall: TILEW, skirt: null, style: 'tile' }));    // restroom
  L.rect('TEL', -10, -59, -2, -50, room({ floor: 'concrete', wall: GREEN, ceil: 'concreteDark', skirt: null, style: 'concrete' }));  // telephone exchange
  L.rect('B', -12.6, -62, -10, -32, corr({ seed: 5 }));
  L.rect('C', -36, -62, -12.6, -59.4, corr({ seed: 7 }));
  L.rect('D', -38.6, -66, -36, -32, corr({ seed: 9 }));
  L.rect('E', -36, -34.6, -12.6, -32, corr({ seed: 11 }));
  L.rect('O2', -20, -46, -12.6, -34.6, room({ floor: 'carpet' }));                                                                    // secretary's anteroom
  L.rect('O', -28, -46, -20, -34.6, room({ floor: 'carpet', wall: ['paintBeige', 0xc8bca0] }));                                       // director's office
  L.rect('K', -36, -46, -28, -34.6, room({ floor: 'tileFloorGreen', surface: 'tile', wall: GREEN, skirt: null, dado: TILEW, dadoH: 1.4, style: 'tile' })); // locker room
  L.rect('R', -36, -59.4, -22, -46, room({ wall: GREEN }));                                                                            // records
  L.rect('SUP', -22, -59.4, -12.6, -46, room({ floor: 'concrete', wall: GREEN, skirt: null, ceil: 'concreteDark', style: 'concrete' })); // supply room
  L.rect('CF', -28, -70, -18, -62, room({ dress: false, floor: 'carpet' }));                                                           // conference (barricaded)
  L.rect('J', -20, -32, -16, -28, room({ floor: 'concrete', wall: GREEN, skirt: null, style: 'concrete' }));                          // janitor
  L.rect('E2', -30, -32, -26, -29, room({ dress: false, floor: 'concrete', wall: GREEN, skirt: null }));                               // closet behind the door that appears
  // hidden service corridor (revealed after the call): six turns down to the stairs
  L.rect('X1', -38.6, -74, -36, -66, corr({ seed: 21, wall: ['paintGreen', 0xb0bca8], density: 1.4 }));
  L.rect('X2', -60, -74, -38.6, -71.4, corr({ seed: 22, wall: ['paintGreen', 0xb0bca8], density: 1.4 }));
  L.rect('XR', -60, -71.4, -50, -62, room({ wall: ['paintGreen', 0xa8b4a0], skirt: null, floor: 'concrete', ceil: 'concreteDark', style: 'concrete', density: 1.4 }));
  L.rect('X3', -62.6, -74, -60, -52, svc({ seed: 23 }));
  L.rect('X4', -72, -54.6, -62.6, -52, svc({ seed: 24 }));
  L.rect('X5', -74.6, -54.6, -72, -37.6, svc({ seed: 25 }));
  L.rect('X6', -78, -40.4, -74.6, -37.6, svc({ seed: 26, wall: 'concreteDark', dado: null, pipes: false }));
  L.rect('STAIRS', -90, -40.4, -78, -37.6, { kind: 'room', y: -6, h: 8.8, floor: 'concrete', wall: 'concreteDark', ceil: 'concreteDark', stairs: { y0: -6, y1: 0, axis: 'x', steps: 18 } });

  // ---------------- links ----------------
  L.open('A', 'L');
  L.open('L', null, { edge: 'e', from: -40.12, to: -37.88, h: 2.4 });               // into the elevator cabin
  L.door('L', 'SEC', { at: 3.6, door: { mat: 'woodDark' }, sign: ['SECURITY'] });
  L.glass('L', 'SEC', { at: 6.8, w: 1.3, y: 0.95, h: 1.0 });
  L.door('L', 'ST', { at: 7, name: 'stairB', door: { metal: true, locked: true, tint: 0x8a9488 }, sign: ['STAIRWELL B'] });
  L.door('A', 'M', { at: -4.5, door: { mat: 'woodDark' }, sign: ['MAIL ROOM'] });
  L.door('A', 'BR', { at: -2, door: { mat: 'woodDark', window: true }, sign: ['BREAK ROOM'] });
  L.open('B', 'A'); L.open('B', 'C'); L.open('B', 'E'); L.open('D', 'C'); L.open('D', 'E');
  L.door('B', 'WC', { at: -45.5, door: { mat: 'woodDark' }, sign: ['RESTROOM'] });
  L.door('B', 'TEL', { at: -54.5, door: { metal: true, tint: 0x9a9a8a }, sign: ['TELEPHONE', 'EXCHANGE'] });
  L.door('BR', 'TEL', { at: -4, door: { metal: true, tint: 0x9a9a8a } });
  L.door('B', 'O2', { at: -40, name: 'o2', filler: true, door: { mat: 'woodDark' }, sign: ['ADMINISTRATION'] });
  L.door('O2', 'O', { at: -41, name: 'office', door: { mat: 'woodDark' }, sign: ['DIRECTOR'] });
  L.door('D', 'K', { at: -40, door: { mat: 'woodDark' }, sign: ['LOCKERS'] });
  L.door('D', 'R', { at: -52, door: { mat: 'woodDark' }, sign: ['RECORDS'] });
  L.door('C', 'R', { at: -30, door: { mat: 'woodDark' }, sign: ['RECORDS'] });
  L.door('C', 'SUP', { at: -17, name: 'sup', filler: true, door: { metal: true, tint: 0x8a8a7a }, sign: ['SUPPLY'] });
  L.door('C', 'CF', { at: -23, name: 'cf', door: { mat: 'woodDark', barricaded: true }, sign: ['CONFERENCE'] });
  L.door('E', 'J', { at: -18, door: { metal: true, tint: 0x7a8a7a }, sign: ['JANITOR'] });
  L.door('E', 'E2', { at: -28, name: 'newdoor', filler: 'closed', door: { mat: 'woodDark', locked: true }, sign: ['ARCHIVE B'] });
  L.door('D', 'X1', { name: 'staff', w: 2.36, h: 2.8, frame: false, door: false, filler: 'closed' });
  L.open('X1', 'X2'); L.open('X2', 'X3'); L.open('X3', 'X4'); L.open('X4', 'X5'); L.open('X5', 'X6'); L.open('X6', 'STAIRS');
  L.door('X2', 'XR', { at: -55, door: { metal: true, tint: 0x6a6e66 }, sign: ['STORAGE 2-C'] });
  L.door('X3', 'XR', { at: -64, door: { metal: true, tint: 0x6a6e66 } });
  L.open('STAIRS', null, { edge: 'w', h: 2.8 });                                       // down into the medical wing (built by medical.js)
  yield* L.buildSteps();

  // ---------------- elevator cabin (same geometry as on the surface) ----------------
  const cabin = buildCabin(a, 13.6, -39, { open: false }); a.props.cabin = cabin;
  a.box(12.0, -0.025, -39, 0.22, 0.06, 2.24, ['metal', 0x8a8a80], { texel: 1, cast: false }); // steel sill between the lobby floor and the cabin floor (top 5 mm proud)
  a.spawn('cabin', 13.6, 0, -39, PI / 2); a.spawn('corridor', 8, 0, -39, PI / 2 * 3);

  // ---------------- lights (housings flush with the ceiling) ----------------
  const fix = (id, x, z, o = {}) => { const r = L.by[id]; return a.fixture(x, z, { y: r.y + r.h - 0.056, dir: o.dir ?? 'x', intensity: o.i ?? 2.8, range: o.range ?? 9, flicker: o.f ?? 'none', len: o.len ?? 1.2, on: o.on }); };
  fix('L', 7, -41.5, { f: 'slow', i: 3.0 }); fix('L', 7, -35.5, { i: 2.6 });
  fix('SEC', 5, -47, { f: 'bad', i: 2.2 }); fix('A', -4, -40); fix('M', -4.5, -35, { dir: 'z', f: 'dying', i: 2.2 });
  fix('BR', -2, -45.5, { i: 2.6 }); fix('WC', -8, -45.5, { dir: 'z', f: 'bad', i: 2.0 }); fix('TEL', -6, -54.5, { f: 'slow', i: 2.2 });
  fix('B', -11.3, -55, { dir: 'z' }); fix('B', -11.3, -46, { dir: 'z', f: 'bad' }); fix('B', -11.3, -36, { dir: 'z' });
  fix('C', -18, -60.7, { f: 'slow' }); fix('C', -30, -60.7); fix('E', -20, -33.3); fix('E', -31, -33.3, { f: 'dying' });
  fix('D', -37.3, -56, { dir: 'z' }); fix('D', -37.3, -45, { dir: 'z', f: 'bad' }); fix('D', -37.3, -36, { dir: 'z' }); fix('D', -37.3, -64, { dir: 'z', f: 'dying', i: 2.2 });
  fix('O2', -16.3, -40.3, { i: 2.4 }); fix('O', -24, -40.3, { dir: 'z', f: 'bad', i: 2.6 }); fix('K', -32, -40.3, { f: 'dying', i: 2.4 });
  fix('R', -29, -55, { i: 2.4 }); fix('R', -29, -49.5, { f: 'slow', i: 2.2 }); fix('SUP', -17.3, -52.7, { dir: 'z', f: 'bad', i: 2.0 }); fix('J', -18, -30, { i: 1.8 });
  // the hidden corridor's lamps stay dark until it is there (point lights shine through walls)
  const extLamps = [fix('X1', -37.3, -70, { dir: 'z', f: 'bad' }), fix('X2', -45, -72.7, { f: 'slow' }), fix('X2', -54, -72.7),
    fix('XR', -55, -66.7, { f: 'dying', i: 1.8 }), fix('X3', -61.3, -66, { dir: 'z', f: 'bad' }), fix('X3', -61.3, -57, { dir: 'z' }),
    fix('X4', -67, -53.3, { f: 'slow' }), fix('X5', -73.3, -48, { dir: 'z', f: 'bad' }), fix('X5', -73.3, -41, { dir: 'z' }), fix('STAIRS', -84, -39, { f: 'bad', i: 3.2, range: 12 })];
  for (const l of extLamps) l.setOn(false);

  // ---------------- furniture, by room purpose ----------------
  const K = placer(G, a);
  for (const fn of [furnishLobby, furnishSecurity, furnishMail, furnishBreak, furnishRestroom, furnishExchange, furnishAnteroom, furnishDirector, furnishLockers, furnishRecords, furnishSupply, furnishJanitor, furnishConference, furnishArchiveB, furnishCorridors, furnishExtension]) { fn(G, a, K, L); yield; }
  yield* K.doneSteps(); yield* L.dressSteps();

  // ---------------- story hooks ----------------
  a.props.links = L.named;
  a.props.doors = { office: L.doors.office, o2: L.named.o2.doorObj, sup: L.named.sup.doorObj };
  const staff = L.named.staff; a.props.curtain = { col: staff.fillerCol, link: staff };
  { // the STAFF ONLY dead end is part of the wall patch: it goes away with it
    const zf = -66 + L.T / 2 + 0.016;
    const sp = P.signPlate(['STAFF ONLY', 'NO ADMITTANCE'], 0.9, 0.28, { bg: '#c8c4a8', size: 15, pw: 256, stripes: '#a02018' }); sp.position.set(-37.3, 1.75, zf); staff.fillerG.add(sp);
    const lv = P.signPlate(['LEVEL 2'], 0.36, 0.12, { bg: '#bcb8a0', size: 14, pw: 128 }); lv.position.set(-37.3, 1.45, zf); staff.fillerG.add(lv);
  }
  a.props.ext = { visible: false }; a.props.extLamps = extLamps; a.props.extReady = false;
  a.reveal = () => { if (a.props.ext.visible) return; staff.setClosed(false); for (const l of extLamps) l.setOn(true); a.props.ext.visible = true; a.props.extReady = true; world.refresh(); };
  a.vanish = (name) => { const q = L.named[name]; if (q && !q.closed) q.setClosed(true); };
  a.appear = (name) => { const q = L.named[name]; if (q && q.closed) q.setClosed(false); };

  // ---------------- zones ----------------
  for (const r of L.R) {
    const tile = ['WC', 'K'].includes(r.id), cor = r.kind === 'corridor';
    const amb = r.stairs ? { roomtone: { vol: 0.4 }, drone: { vol: 0.2 } } : cor ? { ventilation: { vol: 0.32 }, roomtone: { vol: 0.35 } } : tile ? { roomtone: { vol: 0.45 }, drone: { vol: 0.1 } } : { roomtone: { vol: 0.5 }, ventilation: { vol: 0.1, lp: 700 } };
    a.zone([r.x0, r.stairs ? -8 : r.y - 3, r.z0], [r.x1, r.y + r.h + 1.2, r.z1], { name: 'adm-' + r.id, reverb: r.stairs ? 'lab' : cor ? 'corridor' : tile ? 'tile' : r.id === 'L' ? 'lab' : 'room', wet: cor ? 0.5 : 0.38, amb, mood: ADMIN_MOOD, priority: cor ? 1 : 4 });
  }
  a.zone([12.1, -3, -41], [18, 4, -37], { name: 'adm-cabin', reverb: 'elevator', wet: 0.55, amb: { roomtone: { vol: 0.4 }, hum: { vol: 0.06 } }, mood: ADMIN_MOOD, priority: 9 });
  yield* a.bakeSteps();
  return a;
}

// ======================================================================================================================
const mirrorAt = (G, a, K, id, e, s, y, w = 0.6, h = 0.8) => { const m = P.mirror(w, h, true); K.wall(id, e, s, y, m, { parent: a.group }); a.interact({ obj: m, radius: 1.4, reach: false, label: 'Зеркало', onUse: async () => { G.hands.gesture('R', 'reach', 0.4); G.sub('Зеркало закрыто тканью. Снимать её не хочется.', null, 3.2); } }); return m; };
const phoneOn = (a, x, top, z, ry, o = {}) => addPhone(a, { x, y: top, z, ry, deadText: o.dead ?? 'Трубка молчит. Провод перерезан.', ...o });
const planks = (K, x, z, ry) => { const g = new THREE.Group(); for (const [y, rz] of [[0.6, 0.25], [1.2, -0.2], [1.7, 0.12]]) { const b = new THREE.Mesh(boxGeo(1.25, 0.1, 0.04, 1), mat('wood')); b.position.set(0, y, 0); b.rotation.z = rz; b.castShadow = true; g.add(b); } g.position.set(x, 0, z); g.rotation.y = ry; K.fx.add(g); };
const coffeeMaker = () => { const g = new THREE.Group(); const B = (w, h, d, x, y, z, m) => { const q = new THREE.Mesh(boxGeo(w, h, d, 1), m); q.position.set(x, y, z); q.castShadow = true; g.add(q); };
  B(0.22, 0.04, 0.24, 0, 0.02, 0, mat('plastic', { color: 0x2a2a28 })); B(0.19, 0.3, 0.08, 0, 0.15, -0.075, mat('plastic', { color: 0x2a2a28 })); B(0.2, 0.08, 0.2, 0, 0.32, -0.01, mat('plastic', { color: 0x2a2a28 }));
  const pot = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 0.13, 8), flat(0x3a2418)); pot.position.set(0, 0.105, 0.03); g.add(pot); return g; };

function furnishLobby(G, a, K, L) {
  // waiting benches along the south wall, guard window to the north, the elevator to the east
  for (const x of [3.6, 5.4]) K.against('L', 's', x, F.bench(1.5));
  K.against('L', 's', 10.9, F.plant(true)); K.against('L', 'n', 10.9, F.plant(true)); K.against('L', 'n', 9.6, F.trashBin(true, 3));
  K.solid(F.flagStand(), 11.3, -34.0);
  K.wall('L', 'w', -36.4, 1.6, F.poster(['STATION 09', 'LEVEL 2 — ADMIN', '', 'SECURITY  →', 'RECORDS   ←', 'DIRECTOR  ←', 'STAIRS B  ↓'], 0.8, 1.0, { bg: '#d8d0b4', fg: '#1a2418' }));
  K.wall('L', 'w', -42.8, 1.6, F.noticeBoard(0.9, 0.7, 5));
  K.wall('L', 'n', 6.8, 2.45, P.wallClock('23:47'));
  K.wall('L', 'e', -39, 2.62, P.signPlate(['ELEVATOR'], 0.6, 0.18, { bg: '#1a6a2a', fg: '#e8ffe8', size: 16, pw: 192, glow: true }));
  { // payphone: a shelf on the wall with the phone on it, a small sign above
    const sh = new THREE.Group(); const b = new THREE.Mesh(boxGeo(0.4, 0.03, 0.26, 1), mat('metalDark', { color: 0x6a6e66 })); b.position.set(0, 0, 0.13); b.castShadow = true; sh.add(b); K.wall('L', 'e', -42.4, 1.0, sh);
    phoneOn(a, 12 - L.T / 2 - 0.13, 1.016, -42.4, -PI / 2, { dead: 'Таксофон. Гудка нет.' });
    K.wall('L', 'e', -42.4, 1.55, P.signPlate(['TELEPHONE'], 0.4, 0.1, { bg: '#2a3a6a', fg: '#e8e8f8', size: 14, pw: 128 }));
  }
  mirrorAt(G, a, K, 'L', 'e', -35.4, 1.65, 0.7, 1.0);
  K.scraps(2.6, -43.4, 11.4, -33.6, 8, 3, mat('paper'));
}
function furnishSecurity(G, a, K, L) {
  // the guard desk under the window (monitors dead), key box, gun cabinet, files, a coat
  const d = P.desk(1.6, 0.7, { drawers: false }); K.against('SEC', 's', 6.8, d); // the guard sits facing the window
  const z0 = -44 - L.T / 2 - 0.004 - 0.35;
  for (const x of [6.25, 6.85]) K.on(P.crtMonitor({ s: 0.85 }), x, 0.765, z0 + 0.08, PI);
  phoneOn(a, 7.35, 0.765, z0 + 0.12, PI + 0.3); K.on(F.mug(0xc8c0b0), 7.35, 0.765, z0 - 0.18);
  K.solid(P.officeChair({}), 6.6, -45.5, PI - 0.3);
  K.against('SEC', 'w', -47.6, F.metalCabinet(0.9, 1.9, 0.45, 0x5a6058));
  K.cabinetAgainst('SEC', 'n', 6.9, { n: 4, color: 0x8a8a78 });
  K.wall('SEC', 'n', 4.4, 1.5, F.wallBox(0.5, 0.6, 0.1, 0x8a7a50));  // key box
  K.wall('SEC', 'e', -47.2, 1.6, F.noticeBoard(0.8, 0.6, 9));
  K.solid(F.coatRack(true), 2.5, -49.45);
}
function furnishMail(G, a, K, L) {
  // pigeonholes and cartons along the far wall, a sorting table with letters, the copier, a mail cart
  K.against('M', 's', -6.3, P.shelf(1.8, 1.9, 0.4, 6, { kind: 'binders', fill: 0.5, seed: 31 }));
  K.against('M', 's', -4.2, P.shelf(1.6, 1.9, 0.4, 6, { kind: 'boxes', fill: 0.5, seed: 32 }));
  const t = P.table(1.6, 0.8, 0.78, ['wood', 0xa89880]); K.solid(t, -4.4, -34.4, PI / 2);
  K.on(F.scatteredFolders(5, 7, 0.4), -4.4, t.userData.top, -34.7); K.on(F.paperPile(8, 5), -4.4, t.userData.top, -33.95);
  { const cp = new THREE.Group(); const B = (w, h, dd, x, y, z, c) => { const m = new THREE.Mesh(boxGeo(w, h, dd, 1), mat('plastic', { color: c })); m.position.set(x, y, z); m.castShadow = true; m.receiveShadow = true; cp.add(m); };
    B(0.9, 0.85, 0.6, 0, 0.425, 0, 0xb8b0a0); B(0.6, 0.06, 0.45, -0.05, 0.88, 0, 0x7a7a70); B(0.2, 0.02, 0.3, 0.5, 0.6, 0, 0x9a9488); K.against('M', 'e', -36.5, cp); }
  K.solid(F.cart({ load: 'folders', seed: 3 }), -6.9, -32.6, 0.2);
  K.against('M', 'w', -36.8, F.trashBin(true, 8));
  K.wall('M', 'n', -6.6, 1.6, F.noticeBoard(1.0, 0.7, 12));
}
function furnishBreak(G, a, K, L) {
  // table and chairs, a counter with the coffee maker, the drinks machine, a fridge, a water cooler
  const t = P.table(1.4, 0.9, 0.74, ['wood', 0xb0a08a]); K.solid(t, -2.6, -45.2, 0); const tt = t.userData.top;
  for (const [x, z, ry, fall] of [[-3.1, -44.35, PI, 0], [-2.1, -44.35, PI, 0], [-3.1, -46.05, 0, 0], [-1.3, -46.7, 0.6, 1.4]]) K.solid(P.chair({ fallen: fall }), x, z, ry, 0.2);
  K.on(F.mug(0xb04030), -2.9, tt, -45.3); K.on(F.mug(0xe0d8c8), -2.2, tt, -45.0); K.on(F.ashtray(), -2.5, tt, -45.5);
  { const ct = P.table(2.2, 0.6, 0.88, ['wood', 0x8a7a62]); K.against('BR', 'n', -0.2, ct); const zc = -50 + L.T / 2 + 0.004 + 0.3; K.on(coffeeMaker(), -0.9, ct.userData.top, zc - 0.05); K.on(F.mug(0xd8d0c0), -0.4, ct.userData.top, zc); K.on(F.mug(0x5a7a9a), 0.0, ct.userData.top, zc + 0.08); }
  K.against('BR', 'e', -48.6, F.vending());
  K.against('BR', 'e', -42.4, F.waterCooler());
  K.against('BR', 'w', -48.4, F.metalCabinet(0.7, 1.7, 0.6, 0xd8d8cc, 'food', { single: true, vents: false, mat: 'plastic' })); // the fridge
  K.against('BR', 'w', -43.0, F.trashBin(true, 11));
  K.wall('BR', 'w', -45.6, 1.6, F.noticeBoard(1.1, 0.75, 14));
  K.wall('BR', 's', 0.4, 2.1, P.wallClock('23:47'));
  K.wall('BR', 's', -4.8, 1.45, F.wallBox(0.22, 0.3, 0.1, 0xb8ae90));
}
function furnishRestroom(G, a, K, L) {
  // two stalls on the north wall, sinks with covered mirrors on the east wall, the towel box, a bin
  const zw = -50 + L.T / 2, x0 = -10 + L.T / 2;
  for (const x of [x0 + 1.3, x0 + 2.6]) a.box(x, 1.0, zw + 0.75, 0.04, 1.7, 1.5, ['metalDark', 0x8a9a8a], { texel: 1 });
  for (const x of [x0 + 0.65, x0 + 1.95]) { const g = new THREE.Group(); const b = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.2, 0.4, 8), mat('white', { color: 0xe8e8e0 })); b.position.y = 0.2; b.castShadow = true; g.add(b); const tk = new THREE.Mesh(boxGeo(0.4, 0.35, 0.18, 1), mat('white', { color: 0xe8e8e0 })); tk.position.set(0, 0.6, -0.27); g.add(tk); K.put(g, x, zw + 0.36, 0); }
  for (const z of [-46.8, -45.4]) { K.against('WC', 'e', z, F.sink(null)); mirrorAt(G, a, K, 'WC', 'e', z, 1.55, 0.5, 0.65); }
  K.wall('WC', 'e', -43.9, 1.3, F.wallBox(0.28, 0.38, 0.12, 0xb8bcb4));
  K.against('WC', 'w', -42.3, F.trashBin(false, 13));
}
function furnishExchange(G, a, K, L) {
  // telephone exchange: relay racks, the operator's switchboard desk, cable reels on the floor
  for (let i = 0; i < 5; i++) K.against('TEL', 'n', -9.2 + i * 0.64, F.rackEquip(2.1, 40 + i));
  K.against('TEL', 'e', -55.6, F.rackEquip(2.1, 51)); K.against('TEL', 'e', -54.9, F.rackEquip(2.1, 52));
  const d = P.desk(1.8, 0.8, {}); K.put(d, -7.6, -51.9, PI); K.col(-7.6, -51.9, 1.8, 0.8, 0.78, PI).view = false;
  K.on(F.rackEquip(0.5, 60), -7.45, 0.765, -51.9, PI);
  phoneOn(a, -8.25, 0.765, -51.8, PI - 0.2, { dead: 'Коммутатор мёртв. Ни одной лампочки.' });
  K.solid(P.officeChair({ fallen: 1.2 }), -7.4, -53.0, 0.4);
  K.put(F.cableCoil(), -5.2, -57.9); K.solid(F.cableReel(), -3.1, -57.5, 0.5, 0.3);
  K.on(F.toolbox(), -9.35, 0, -51.0, 0.3);
}
function furnishAnteroom(G, a, K, L) {
  // the secretary: desk with a typewriter, files, visitor chairs, coats
  const d = P.desk(1.6, 0.75, {}); K.put(d, -16.6, -43.6, -PI / 2); K.col(-16.6, -43.6, 1.6, 0.75, 0.78, -PI / 2).view = false;
  K.on(F.typewriter(), -16.6, 0.765, -43.45, -PI / 2); K.on(F.paperPile(6, 9), -16.55, 0.765, -42.95, 0.2);
  phoneOn(a, -16.55, 0.765, -44.15, -PI / 2 + 0.3);
  K.solid(P.officeChair({}), -17.55, -43.6, PI / 2);
  for (const z of [-37.0, -37.9]) K.solid(P.chair({}), -13.15, z, -PI / 2, 0.2);
  K.cabinetAgainst('O2', 'n', -19.0, { n: 4, color: 0x8a8a78 }); K.cabinetAgainst('O2', 'n', -18.42, { n: 4, color: 0x8f9a8a });
  K.solid(F.coatRack(false), -19.45, -35.15);
  K.against('O2', 's', -16.0, F.plant(true));
  K.wall('O2', 'n', -15.2, 1.6, F.framedPicture(0.6, 0.45, 1));
  K.wall('O2', 's', -18.4, 1.7, F.noticeBoard(0.8, 0.6, 21));
}
function furnishDirector(G, a, K, L) {
  // the director: desk facing the door (LOG1 in the top drawer), the memo on top, bookcase, armchairs, the flag
  const d = K.desk(-24.6, -40.3, -PI / 2, 1.8, 0.85, {});
  const dr = d.userData.drawers[0]; a.props.deskDrawer = dr.userData.drawer; a.props.desk = d;
  a.props.log1 = K.itemIn(dr, 'LOG1', 0.02, -0.22, 0.2);
  K.item('memo_director', -24.7, 0.765, -40.35, 0.4);
  K.on(P.lampDesk(), -24.45, 0.765, -41.0, 0.3);
  a.props.phoneOffice = phoneOn(a, -24.5, 0.765, -39.75, -PI / 2 + 0.3);
  K.solid(P.officeChair({}), -25.75, -40.3, PI / 2);
  for (const z of [-39.2, -41.5]) K.solid(F.armchair(0x5a3a2a), -22.75, z, -PI / 2 + (z > -40 ? 0.3 : -0.3));
  K.against('O', 'n', -25.0, P.shelf(1.8, 2.2, 0.4, 5, { kind: 'binders', fill: 0.7, seed: 41, mat: ['woodDark', 0x7a6a58] }));
  K.against('O', 'w', -37.0, F.metalCabinet(0.9, 1.9, 0.45, 0x6a6458));
  K.solid(F.flagStand(), -27.4, -45.3);
  K.wall('O', 'w', -41.5, 1.7, F.framedPicture(0.7, 0.5, 2)); K.wall('O', 's', -24.0, 1.75, F.framedPicture(0.5, 0.38, 0));
  K.wall('O', 'n', -22.2, 2.1, P.wallClock('23:47'));
  K.against('O', 's', -21.0, F.trashBin(true, 17));
}
function furnishLockers(G, a, K, L) {
  // lockers on both long walls (one hides the player, one holds the lab coat with LOG3), the bench with the phone
  const off = L.T / 2 + L.DT + 0.268, zn = -46 + off, zs = -34.6 - off, lockers = [];
  for (let i = 0; i < 8; i++) lockers.push(addLocker(a, { x: -35.5 + i * 0.49, z: zn, ry: 0, hide: i === 5, id: 'locker-adm', color: i % 2 ? 0x6f8a78 : 0x78907e }));
  for (let i = 0; i < 6; i++) lockers.push(addLocker(a, { x: -35.0 + i * 0.49, z: zs, ry: PI, hide: false, id: 'locker-adm2', color: i % 2 ? 0x6f8a78 : 0x78907e }));
  const lk = lockers[2];
  { const coat = new THREE.Group(); const cb = new THREE.Mesh(boxGeo(0.34, 0.85, 0.08, 1), mat('white', { color: 0xc8c8c0 })); cb.position.set(0, 0.72, -0.12); coat.add(cb); const hk = new THREE.Mesh(boxGeo(0.02, 0.06, 0.02, 1), flat(0x888888)); hk.position.set(0, 1.16, -0.12); coat.add(hk); lk.group.add(coat); }
  const tape = G.itemsSys.makeMesh(G.itemsSys.defOf('LOG3')); P.restOn(lk.group, tape, 0.02, 1.21, 0.12, 0.4); // at the front edge of the locker's shelf: visible as soon as the door opens, also from the side
  const it = G.itemsSys.pickup(a, 'LOG3', tape, { examine: true, hitbox: [0.16, 0.08, 0.12, 0, 0.02, 0] }); it.can = () => lk.open; a.props.log3 = it; a.props.lockerCoat = lk; a.props.lockers = lockers;
  const bench = P.table(2.4, 0.42, 0.44, ['wood', 0xa89880]); K.solid(bench, -32.2, -40.3, 0, 0.3); const bt = bench.userData.top;
  const ph = addPhone(a, { x: -31.6, y: bt, z: -40.3, ry: 0.5, deadText: 'Провод оборван.', onAnswer: async (st) => { if (G.onPhoneAnswer) await G.onPhoneAnswer(st); } });
  a.props.phone = ph; ph.it.label = () => (ph.ringing ? 'Ответить на звонок' : 'Телефон');
  a.props.diary2 = K.item('diary_2', -32.95, bt, -40.3, -0.2);
  K.on(F.mug(0x7a8a9a), -32.45, bt, -40.25);
  K.against('K', 'e', -38.0, F.sink(null)); mirrorAt(G, a, K, 'K', 'e', -38.0, 1.6, 0.5, 0.7);
  K.against('K', 'e', -43.4, F.trashBin(true, 19));
  K.solid(P.officeChair({ fallen: 0.9 }), -29.4, -36.6, 2.4);
}
function furnishRecords(G, a, K, L) {
  // rows of filing cabinets (LOG2 in one drawer), carton shelving in aisles, the card catalogue, a reading table
  const cabs = []; for (let i = 0; i < 6; i++) cabs.push(K.cabinetAgainst('R', 's', -35.2 + i * 0.53, { n: 4, color: [0x8f9a8a, 0x8a8a78, 0x9a9a88][i % 3] }));
  a.props.log2 = K.itemIn(cabs[3].drawers[1], 'LOG2', 0.0, -0.1, 0.1);
  for (let i = 0; i < 4; i++) K.cabinetAgainst('R', 's', -27.6 + i * 0.53, { n: 4, color: 0x8a8a78, live: i % 2 === 0 });
  for (const x of [-31.5, -27.2]) for (const z of [-56.2, -53.6]) {
    K.solid(P.shelf(2.4, 2.1, 0.42, 5, { kind: 'boxes', fill: 0.75, seed: Math.round(-x * 10 - z) }), x - 0.23, z, -PI / 2, 0.5);
    K.solid(P.shelf(2.4, 2.1, 0.42, 5, { kind: 'binders', fill: 0.6, seed: Math.round(-x * 3 - z * 7) }), x + 0.23, z, PI / 2, 0.5);
  }
  K.against('R', 'e', -51.0, F.cardCatalog(6, 6));
  K.against('R', 'e', -55.4, P.shelf(1.8, 2.1, 0.42, 5, { kind: 'boxes', fill: 0.6, seed: 77 }));
  const t = P.table(1.4, 0.7, 0.76, ['wood', 0xaa9a88]); K.solid(t, -24.6, -48.4, 0, 0.3); const tt = t.userData.top;
  a.props.diary1 = K.item('diary_1', -25.05, tt, -48.45, 0.3); K.item('DIR', -24.15, tt, -48.5, -0.5);
  a.props.phoneRecords = phoneOn(a, -24.6, tt, -48.25, -0.3, { dead: 'В трубке — тишина.' });
  K.solid(P.chair({ fallen: 1.4 }), -23.4, -49.7, 0.8, 0.2);
  K.solid(P.boxStack(3), -35.0, -58.4, 0.2);
  K.solid(F.stepLadder(1.6, false), -33.6, -50.2, 0.5);
}
function furnishSupply(G, a, K, L) {
  for (const x of [-20.95, -18.95]) K.against('SUP', 'n', x, P.shelf(1.8, 2.2, 0.45, 5, { kind: 'boxes', fill: 0.8, seed: Math.round(-x) }));
  K.against('SUP', 'e', -55.0, P.shelf(1.8, 2.2, 0.45, 5, { kind: 'parts', fill: 0.7, seed: 61 }));
  K.against('SUP', 'e', -50.0, P.shelf(1.8, 2.2, 0.45, 5, { kind: 'linen', fill: 0.6, seed: 62 }));
  K.solid(F.cart({ load: 'boxes', seed: 5 }), -18.5, -49.0, 0.4); K.solid(F.stepLadder(1.6, false), -21.2, -47.0, 1.2);
  K.solid(F.toolbox(), -14.0, -47.0, 0.4, 0.2); K.solid(F.crate(0.6, 3), -15.2, -47.4, 0.2); K.solid(F.crate(0.6, 4), -15.25, -48.1, -0.1);
}
function furnishConference(G, a, K, L) {
  // the conference room behind the barricade: the long table, chairs pushed back in a hurry, a projector screen, a dead lamp
  const t = P.table(3.2, 1.1, 0.74, ['wood', 0x8a7056]); K.solid(t, -23.0, -66.0, 0, 0.3); const tt = t.userData.top;
  for (const [x, z, ry, f] of [[-24.2, -67.0, 0, 0], [-23.0, -67.1, 0.1, 0], [-21.8, -67.3, 0.5, 0], [-24.2, -65.0, Math.PI, 0], [-22.9, -64.6, Math.PI + 0.4, 0], [-21.5, -63.8, 2.2, 1.3]]) K.solid(P.chair({ fallen: f || 0 }), x, z, ry, 0.2);
  K.on(F.paperPile(4, 11), -23.6, tt, -66.1, 0.3); K.on(F.mug(0xd8d0c0), -22.2, tt, -65.8); K.on(F.ashtray(), -22.8, tt, -66.2);
  K.wall('CF', 's', -23.0, 1.6, F.poster(['STATION 09', 'ACOUSTIC PROGRAM', 'Q4 1986 REVIEW'], 1.4, 1.0, { bg: '#d8d4c4', fg: '#1a1a18' }));
  K.wall('CF', 'e', -66.0, 2.2, P.wallClock('23:47'));
  const r = L.by.CF, lp = a.fixture(-23.0, -66.0, { y: r.y + r.h - 0.056, dir: 'x', intensity: 1.8, range: 7, len: 1.2, on: false }); lp.setOn(false);
}
function furnishArchiveB(G, a, K, L) {
  // "ARCHIVE B": a closet that was not there before; shelves of cartons, one box fallen open
  K.against('E2', 'n', -28.0, P.shelf(1.8, 2.1, 0.45, 5, { kind: 'boxes', fill: 0.9, seed: 131 }));
  K.solid(F.crate(0.5, 21), -29.2, -30.0, 0.3); K.scraps(-29.7, -30.6, -26.3, -29.4, 4, 33, mat('paper'));
}
function furnishJanitor(G, a, K, L) {
  K.against('J', 's', -18.6, P.shelf(1.2, 1.9, 0.4, 4, { kind: 'jars', fill: 0.7, seed: 71 }));
  K.against('J', 'e', -30.0, F.sink(null));
  K.solid(F.mopBucket(), -19.2, -30.2, 0.3, 0.2); K.put(F.wetFloorSign(), -16.9, -30.6, 0.6);
}
function furnishCorridors(G, a, K, L) {
  // A: drinking fountain and the corridor phone; B: carts; the barricaded conference room; scraps on the floors
  K.wall('A', 'n', -7.2, 0.9, F.wallFountain());
  { const t1 = P.table(0.9, 0.45, 0.74, ['wood', 0xa89880]); K.against('A', 's', -8.6, t1); a.props.corridorPhone = phoneOn(a, -8.6, t1.userData.top, -38.7 - L.T / 2 - L.DT - 0.004 - 0.225, PI - 0.3); }
  const ch = P.officeChair({ fallen: 0.9 }); K.put(ch, -24.0, -33.3, 0, 0, a.group); a.props.moveChair = ch;
  const crate = F.crate(0.7, 5); K.put(crate, -11.85, -51.0, 0.2, 0, a.group); a.props.moveCrate = crate; a.props.moveCrateCol = a.colFor(crate);
  K.solid(F.cart({ load: 'linen', seed: 4 }), -11.3, -57.8, 1.4);
  planks(K, -23, -62 + L.T / 2 + 0.05, 0);
  const pm = mat('paper');
  K.scraps(-9.6, -41.0, 1.6, -39.0, 10, 5, pm); K.scraps(-12.3, -61.6, -10.3, -32.4, 14, 6, pm); K.scraps(-35.6, -61.7, -12.9, -59.7, 12, 7, pm); K.scraps(-38.3, -65.6, -36.3, -32.4, 12, 8, pm); K.scraps(-35.6, -34.3, -12.9, -32.3, 10, 9, pm);
  K.put(F.fallenTile(2.8, 3), -37.3, -63.4);
}
function furnishExtension(G, a, K, L) {
  // the service corridor: rubble, fallen tiles, a toppled cone; the storage room with tipped shelving
  K.put(F.fallenTile(2.8, 7), -48.0, -72.7); K.put(F.cone(true), -61.3, -60.4, 0.8); K.put(F.fallenTile(2.8, 9), -67.0, -53.3, 1.0);
  K.against('X5', 'w', -45.0, F.gasCylinder(0x5a3a2a)); K.put(F.cableCoil(), -73.6, -51.0);
  for (const x of [-58.6, -56.6]) K.against('XR', 'n', x, P.shelf(1.8, 2.2, 0.45, 5, { kind: 'boxes', fill: 0.5, seed: Math.round(-x * 3) }));
  { const g = new THREE.Group(); const sh = P.shelf(1.8, 2.2, 0.45, 5, { kind: 'empty' }); sh.rotation.x = -PI / 2; sh.position.set(0, 0, -1.1); g.add(sh); K.solid(g, -54.4, -66.2, 0.3, 0.3); }
  K.solid(F.crate(0.7, 11), -51.2, -63.0, 0.2); K.solid(F.crate(0.5, 12), -51.3, -63.8, 0.6); K.solid(P.boxStack(3), -52.4, -70.6, 0.4);
  K.scraps(-59.6, -73.7, -39.0, -71.7, 12, 12, mat('paper'));
}
