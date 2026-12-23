// Surface: car at the gate, muddy road, forest, fence, building facade with sign, guard lobby, breaker room, freight elevator (surface cabin).
import * as THREE from 'three';
import { Area } from '../area.js';
import { furnishGround } from '../furnish.js';
import * as P from '../props.js';
import { mat, flat, glow, boxGeo, labelTex, labelMat } from '../../engine/textures.js';
import { buildCar } from '../car.js';
import { dressRoom, dressGround, wallDecals } from '../decor.js';
import { buildCabin } from '../cabin.js';
import { Door } from '../../interaction/door.js';
import { addLever, addBreaker, drawerBehavior } from '../../interaction/devices.js';

export const NIGHT = { fog: [0x0b1318, 0.03], ambient: [0x26333a, 0.95], hemi: [0x30424c, 0x14180e, 0.55], bg: 0x0b1318 };
export const DAWN = { fog: [0xa8a8b4, 0.024], ambient: [0x9a9eb0, 2.6], hemi: [0xb8c0d8, 0x6a6a5a, 1.5], bg: 0xa8a8b4 };
export const CARM = { fog: [0x0b1318, 0.03], ambient: [0x8a98a0, 1.5], hemi: [0xa0b0bc, 0x3a3a30, 1.1], bg: 0x0b1318 };
const IN = { fog: [0x0a0e0c, 0.03], ambient: [0x2a3028, 0.85], hemi: [0x2c3830, 0x12140e, 0.5], bg: 0x0a0e0c };

function calendarTex() {
  const lines = ['NOVEMBER 1986', 'S  M  T  W  T  F  S', '                  1', ' 2  3  4  5  6  7  8', ' 9 10 11 12 13 14 15', '16 17 18 X19 20 21 22', '23 24 25 26 27 28 29', '30'];
  return labelTex(lines, { w: 192, h: 160, bg: '#d4cfb4', fg: '#2a1c18', size: 13, border: '#5a2a20', font: 'bold 13px Courier New' });
}

export function* buildGround(G, world) {
  const a = new Area(world, 'ground', [0, 0, 0], NIGHT);
  const flickerLamps = [];
  // ---------------- terrain ----------------
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(160, 170), mat('mud')); ground.geometry.rotateX(-Math.PI / 2);
  { const uv = ground.geometry.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * 40, uv.getY(i) * 42); }
  ground.position.set(0, -0.03, -35); ground.receiveShadow = true; a.group.add(ground);
  const road = new THREE.Mesh(new THREE.PlaneGeometry(6.5, 52), mat('asphalt')); road.geometry.rotateX(-Math.PI / 2); { const uv = road.geometry.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * 3, uv.getY(i) * 26); }
  road.position.set(0, 0.0, -6); road.receiveShadow = true; a.group.add(road);
  a.floorZone(-60, -80, 60, 30, { surface: 'mud', y: 0 }); a.floorZone(-3.2, -9, 3.2, 20, { surface: 'concrete', y: 0 });
  a.floorZone(-3.2, -32, 3.2, -9, { surface: 'concrete', y: 0 });
  // invisible boundary colliders (forest / fence)
  const inv = (x0, z0, x1, z1) => a.addCol(x0, 0, z0, x1, 4, z1, { occ: 0, view: false });
  inv(-5.2, -9, -4.2, 14); inv(4.2, -9, 5.2, 14); inv(-5.2, 14, 5.2, 15);        // road corridor before the gate
  inv(-13, -33, -12.4, -9); inv(12.4, -33, 13, -9);                                // yard side fences
  inv(-13, -9.4, -3.4, -8.8); inv(3.4, -9.4, 13, -8.8);                              // fence line either side of gate, right up to its posts
  // ---------------- forest (instanced) ----------------
  {
    const N = 260, trunkG = new THREE.CylinderGeometry(0.2, 0.32, 9, 6), coneG = new THREE.ConeGeometry(2.3, 5.2, 7), coneG2 = new THREE.ConeGeometry(1.7, 4.4, 7);
    const trunks = new THREE.InstancedMesh(trunkG, mat('bark'), N), c1 = new THREE.InstancedMesh(coneG, mat('foliage'), N), c2 = new THREE.InstancedMesh(coneG2, mat('foliage'), N);
    const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), s = new THREE.Vector3(), p = new THREE.Vector3(); let n = 0;
    let seedV = 1; const rnd = () => { seedV = (seedV * 16807) % 2147483647; return seedV / 2147483647; };
    while (n < N) {
      const x = (rnd() - 0.5) * 120, z = -75 + rnd() * 100;
      if (Math.abs(x) < 6.2 && z > -10) continue; if (Math.abs(x) < 14 && z < -8 && z > -34) continue; if (Math.abs(x) < 14.5 && z < -30 && z > -62) continue;
      const h = 0.8 + rnd() * 0.6; q.setFromEuler(new THREE.Euler((rnd() - 0.5) * 0.08, rnd() * 6, (rnd() - 0.5) * 0.08));
      s.set(h, h, h); p.set(x, 4.5 * h, z); m4.compose(p, q, s); trunks.setMatrixAt(n, m4);
      p.set(x, 8.2 * h, z); m4.compose(p, q, s); c1.setMatrixAt(n, m4); p.set(x, 10.8 * h, z); m4.compose(p, q, s); c2.setMatrixAt(n, m4); n++;
    }
    for (const m of [trunks, c1, c2]) { m.castShadow = false; m.receiveShadow = false; m.frustumCulled = false; a.group.add(m); }
  }
  // ---------------- fence ----------------
  {
    const fm = ['metalDark', 0x6a6458], wire = flat(0x585850);
    for (let x = -40; x <= 40; x += 2.2) { if (Math.abs(x) < 3.6) continue; const lean = (Math.sin(x * 12.9) * 0.12); const post = a.box(x, 1.1, -9, 0.1, 2.2, 0.1, fm, { cast: false, texel: 1 }); post.rotation.z = lean; if (Math.sin(x * 3.1) > 0.75) post.rotation.x = 0.35; }
    for (const y of [0.5, 1.0, 1.5, 2.0]) for (const s of [-1, 1]) a.box(s * 21.8, y, -9, 36.4, 0.03, 0.03, wire, { cast: false });
    for (const s of [-1, 1]) for (let z = -31; z < -9; z += 2.2) a.box(s * 12.5, 1.1, z, 0.1, 2.2, 0.1, fm, { cast: false, texel: 1 });
    for (const y of [0.6, 1.2, 1.8]) for (const s of [-1, 1]) a.box(s * 12.5, y, -20, 0.03, 0.03, 22, wire, { cast: false });
  }
  // ---------------- gate ----------------
  const gate = { open: false, leaves: [], busy: false }; a.gate = gate;
  {
    const gm = ['rust', 0xaa9a88];
    for (const s of [-1, 1]) { a.box(s * 3.4, 1.4, -9, 0.34, 2.8, 0.34, ['concrete', 0xaaaaa0], { col: true, texel: 2 }); }
    for (const s of [-1, 1]) {
      const g = new THREE.Group(); g.position.set(s * 3.2, 0, -9);
      const add = (w, h, d, x, y, z) => { const m = new THREE.Mesh(boxGeo(w, h, d, 1), mat(gm[0], { color: gm[1] })); m.position.set(x, y, z); m.castShadow = true; g.add(m); return m; };
      add(3.1, 0.1, 0.1, -s * 1.55, 0.35, 0); add(3.1, 0.1, 0.1, -s * 1.55, 1.2, 0); add(3.1, 0.1, 0.1, -s * 1.55, 2.2, 0);
      for (let i = 0; i < 9; i++) add(0.06, 2.3, 0.06, -s * (0.1 + i * 0.36), 1.2, 0);
      add(3.0, 0.07, 0.07, -s * 1.5, 1.5, 0).rotation.z = s * 0.4;
      a.group.add(g); gate.leaves.push({ g, s });
    }
    gate.col = a.addCol(-3.2, 0, -9.2, 3.2, 2.4, -8.8, { occ: 0.5, view: false });
    gate.sign = P.signPlate(['PRIVATE PROPERTY', 'NO TRESPASSING'], 0.9, 0.35, { bg: '#c8c4a8', size: 18, pw: 256 }); gate.sign.position.set(-2.9, 1.7, -9.15); a.add(gate.sign);
    const c = new THREE.Group(); c.position.set(0, 1.2, -9); gate.it = a.interact({ obj: c, radius: 1.6, hitbox: [5.6, 2.4, 1.2], enabled: false, label: 'Открыть ворота', onUse: () => gate.openGate && gate.openGate() }); a.add(c); gate.it.anchor = () => a.W(-0.2, 1.25, -9.0); gate.it.reachDist = 0.95; gate.it.hold = 1.6; gate.it.holdMin = 1.4;
    gate.openGate = async () => {
      if (gate.open || gate.busy) return; gate.busy = true; gate.it.enabled = false;
      G.audio.play('metalGate', { pos: a.W(0, 1.2, -9), vol: 1, ref: 4 }); G.audio.play('gateClang', { pos: a.W(0, 1.2, -9), vol: 0.5, ref: 4, delay: 0.1 });
      await new Promise((res) => { let t = 0; const stop = G.addTicker((dt) => { t += dt; const k = Math.min(1, t / 2.6), e = k * k * (3 - 2 * k); for (const l of gate.leaves) l.g.rotation.y = -l.s * e * 1.45; if (k >= 1) { stop(); res(); } }); });
      gate.col.enabled = false; gate.open = true; gate.busy = false;
    };
    // at once, without the animation: a continued game has to find the gate as the story left it (the area is built with it shut)
    gate.set = (open) => { for (const l of gate.leaves) l.g.rotation.y = open ? -l.s * 1.45 : 0; gate.col.enabled = !open; gate.open = open; gate.busy = false; gate.it.enabled = false; };
  }
  // ---------------- lamp pole near gate ----------------
  a.box(3.6, 3, -5.2, 0.16, 6, 0.16, ['woodDark', 0x777066], { texel: 2 }); a.box(3.0, 5.85, -5.2, 1.2, 0.12, 0.12, ['woodDark', 0x777066]); a.box(2.5, 5.7, -5.2, 0.4, 0.15, 0.3, ['metalDark', 0x888]);
  { const lm = new THREE.Mesh(new THREE.SphereGeometry(0.12, 6, 5), glow(0xffa860)); lm.position.set(2.5, 5.55, -5.2); a.group.add(lm); a.lamp(2.5, 5.4, -5.2, { color: 0xffa860, intensity: 14, range: 22, flicker: 'bad', mesh: lm, litMat: glow(0xffa860), offMat: flat(0x302018) }); }
  // ---------------- car ----------------
  const car = buildCar(a, { x: 0, z: 0, ry: 0 }); a.props.car = car; for (const l of [...car.spots, car.dome]) G.world.pin(l); car.setLights(true); // pinned: see World.pin
  // ---------------- props outside ----------------
  const barrel = (x, z) => { const b = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.3, 0.9, 8), mat('rust')); b.position.set(x, 0.45, z); b.castShadow = true; a.group.add(b); };
  barrel(8, -26); barrel(8.7, -25.4); barrel(-9.5, -22); a.box(-8, 0.45, -28, 1.4, 0.9, 1.0, ['concrete', 0x9a9a90], { col: true }); a.box(9, 0.6, -14, 2.2, 1.2, 1.0, ['concreteDark', 0x999], { col: true });
  a.box(-10.5, 1.2, -17, 3.2, 2.4, 2.2, ['rust', 0x887766], { col: true, texel: 1.5 }); // rusted shed / container
  // ---------------- building facade ----------------
  const wallM = ['concreteDark', 0xbbbbb0], TH = 0.4;
  a.wall(-14, -32, 14, -32, { h: 5.4, mat: wallM, t: TH, open: [{ at: 2.6, w: 1.3, h: 2.3 }, { at: -7, w: 5, h: 1.3, y: 1.0, frame: false }] });
  a.ceiling(-14, -48, 14, -32, 5.4, 'concreteDark'); a.box(0, 5.565, -40, 29, 0.3, 17, ['concrete', 0x777770], { cast: false }); // 1.5 cm above the ceiling plane (was coplanar: z-fighting)
  a.wall(-14, -48, 14, -48, { h: 5.4, mat: wallM, t: TH, open: [{ at: 1, w: 1.0, h: 2.1 }] }); a.wall(-14, -48, -14, -32, { h: 5.4, mat: wallM, t: TH }); a.wall(14, -48, 14, -32, { h: 5.4, mat: wallM, t: TH, open: [{ at: -39, w: 3.4, h: 2.86, frame: false }] }); // the opening is the elevator cabin: this wall used to cut it in half
  a.box(2.6, 2.5, -31.75, 2.4, 0.3, 0.5, ['concrete', 0x888880], { texel: 1 }); // canopy
  a.props.entryDoor = new Door(a, { x: 2.6, z: -32, axis: 'x', hinge: -1, swing: -1, metal: true, w: 1.3, tint: 0x887766, open: 0.42 });
  const sign = P.signPlate(['STATION 09', 'UNAUTHORIZED ACCESS', 'PROHIBITED'], 3.0, 1.0, { bg: '#d2cdb0', fg: '#1a1a14', size: 34, pw: 384, border: '#331c18', stripes: '#7a1a14' });
  sign.position.set(2.6, 3.6, -31.78); sign.rotation.z = 0.025; a.add(sign); a.props.sign = sign;
  a.interact({ obj: sign, radius: 2.5, hitbox: [3.2, 1.2, 0.6, 0, 0, 0], reach: false, label: 'Прочитать табличку', onUse: async () => { await G.ui.read('ТАБЛИЧКА НА СТЕНЕ', 'STATION 09\n\nНЕСАНКЦИОНИРОВАННЫЙ ДОСТУП ЗАПРЕЩЁН', 'R — закрыть'); } });
  a.box(-8, 0.1, -31.6, 4, 0.2, 0.8, ['concrete', 0x888880], { texel: 1.5 }); a.box(2.6, 0.12, -31.3, 2.6, 0.24, 1.2, ['concrete', 0x888880], { col: false });
  { const o2 = P.signPlate(['AUTHORIZED', 'PERSONNEL ONLY'], 0.8, 0.28, { bg: '#c0b890', size: 17, pw: 192 }); o2.position.set(-2.6, 1.6, -31.78); a.add(o2); }
  // ---------------- lobby interior ----------------
  const lobby = { x0: -13.8, x1: 13.8, z0: -47.8, z1: -32.2 };
  a.floor(-14, -48, 14, -32, { mat: 'tileCheck', texel: 1.0, surface: 'tile' });
  // interior wall skin (paint) as thin boxes slightly inside
  const skin = (x0, z0, x1, z1) => { if (Math.abs(z0 - z1) < 1e-6) a.box((x0 + x1) / 2, 1.6, z0, x1 - x0, 3.2, 0.06, 'paintGreen', { texel: 3.2, cast: false }); else a.box(x0, 1.6, (z0 + z1) / 2, 0.06, 3.2, z1 - z0, 'paintGreen', { texel: 3.2, cast: false }); };
  // low interior ceiling (dirty panels) so the facade can be tall
  a.ceiling(-13.8, -47.8, 13.8, -32.2, 3.2, 'ceiling'); a.box(0, 3.315, -40, 27.6, 0.2, 15.6, 'concrete', { cast: false });
  // inner walls (paint) with openings matching the facade
  a.wall(-13.7, -32.3, 13.7, -32.3, { h: 3.2, mat: 'paintGreen', t: 0.1, col: false, open: [{ at: 2.6, w: 1.3, h: 2.3 }, { at: -7, w: 5, h: 1.3, y: 1.0, frame: false }] });
  a.wall(-13.7, -47.7, 13.7, -47.7, { h: 3.2, mat: 'paintGreen', t: 0.1, col: false, open: [{ at: 1, w: 1.0, h: 2.1 }] });
  a.wall(-13.7, -47.7, -13.7, -32.3, { h: 3.2, mat: 'paintGreen', t: 0.1, col: false }); a.wall(13.7, -47.7, 13.7, -32.3, { h: 3.2, mat: 'paintGreen', t: 0.1, col: false, open: [{ at: -39, w: 3.2, h: 2.6, frame: false }] });
  // partition between the entry hall and the back of the lobby? keep one big hall with a low counter
  a.box(-4.5, 0.55, -37.5, 5.5, 1.1, 0.4, ['woodDark', 0xaaa090], { col: true, texel: 1.2 }); // reception counter
  a.box(-1.5, 0.55, -39.8, 0.4, 1.1, 4.6, ['woodDark', 0xaaa090], { col: true, texel: 1.2 });
  // ---- lights (off until power restored) ----
  const lobbyLamps = [];
  for (const [x, z] of [[-8, -38], [-2, -41], [5, -38], [9, -43], [-8, -45]]) lobbyLamps.push(a.fixture(x, z, { on: false, flicker: Math.random() < 0.5 ? 'bad' : 'none', intensity: 3.2, range: 11 }));
  a.props.lobbyLamps = lobbyLamps;
  // ---- guard desk by the window ----
  const desk = P.desk(3.6, 0.8, { drawers: false }); desk.position.set(-7, 0, -32.75); a.add(desk); a.addCol(-8.8, 0, -33.15, -5.2, 0.9, -32.35, { occ: 0.2, view: true });
  const mons = [];
  for (let i = 0; i < 3; i++) { const m = P.crtMonitor(); m.position.set(-8.2 + i * 1.2, 0.77, -32.85); m.rotation.y = Math.PI + (i === 1 ? 0.08 : -0.05 * i); a.add(m); mons.push(m); }
  a.props.monitors = mons;
  const cam2 = P.crtMonitor({ s: 0.9 }); cam2.position.set(-3.6, 1.1, -37.4); cam2.rotation.y = Math.PI * 0.5; // on the counter (dead)
  const ch1 = P.officeChair({ fallen: true }); ch1.position.set(-6.4, 0, -35.2); a.add(ch1); const ch2 = P.officeChair(); ch2.position.set(-9.0, 0, -34.6); ch2.rotation.y = 2.4; a.add(ch2); const ch3 = P.chair({ fallen: 1.2 }); ch3.position.set(-2.5, 0, -36); a.add(ch3); const ch4 = P.chair({ fallen: 0.2 }); ch4.position.set(3, 0, -44); a.add(ch4);
  // broken glass + scattered papers
  { const gm = flat(0x4a5a58); for (let i = 0; i < 34; i++) { const s = 0.03 + Math.random() * 0.06; const sh = new THREE.Mesh(boxGeo(s, 0.01, s * 0.6, 1), gm); sh.position.set(-9.5 + Math.random() * 5.5, 0.006, -34.5 + Math.random() * 2); sh.rotation.y = Math.random() * 3; a.group.add(sh); }
    const pm = ['paper', 0xd0c8a8]; for (let i = 0; i < 22; i++) { const m = new THREE.Mesh(boxGeo(0.2, 0.004, 0.27, 1), mat('paper')); m.position.set(-12 + Math.random() * 24, 0.0022 + i * 0.0001, -46 + Math.random() * 13); m.rotation.y = Math.random() * 6; m.receiveShadow = true; a.group.add(m); } }
  // calendar, exit sign, posters
  { const t = calendarTex(); const cal = new THREE.Mesh(new THREE.PlaneGeometry(0.62, 0.52), labelMat(t)); cal.position.set(-13.63, 1.6, -40); cal.rotation.y = Math.PI / 2; a.add(cal); a.props.calendar = cal; }
  { const ex = P.signPlate(['EXIT'], 0.5, 0.18, { bg: '#1a6a2a', fg: '#e8ffe8', size: 26, pw: 96, glow: true }); ex.position.set(2.6, 2.6, -32.45); ex.rotation.y = Math.PI; a.add(ex); }
  { const lt = P.signPlate(['FREIGHT ELEVATOR', '← PRESS CALL LEVER'], 1.2, 0.3, { bg: '#c8c0a0', size: 17, pw: 256 }); lt.position.set(12.85, 2.35, -36.84); a.add(lt); } // on the north face of the shaft wall stub, facing the lobby
  // shelves / filing at the back
  { const sh = P.shelf(2, 2.2, 0.5, 4, { fill: 0.6 }); sh.position.set(-11, 0, -45.5); a.add(sh); a.addCol(-12, 0, -45.8, -10, 2.2, -45.2, { occ: 0.5 }); const sh2 = P.shelf(2, 2.2, 0.5, 4, { fill: 0.5 }); sh2.position.set(-8, 0, -45.5); sh2.rotation.z = 0.0; a.add(sh2); a.addCol(-9, 0, -45.8, -7, 2.2, -45.2, { occ: 0.5 }); }
  { const bx = P.boxStack(4); bx.position.set(6, 0, -45); a.add(bx); a.colFor(bx); const bx2 = P.boxStack(3); bx2.position.set(7.5, 0, -45.2); a.add(bx2); a.colFor(bx2); }
  // dead wall phone / radiator
  { const rd = P.radiator(1.2); rd.position.set(-13.6, 0, -43); rd.rotation.y = Math.PI / 2; a.add(rd); }
  // ---------------- breaker room ----------------
  a.room(-3, -56, 5, -48, { h: 3.0, floor: 'concrete', wall: 'concreteDark', walls: { s: false }, ceil: 'ceiling' });
  a.fixture(1, -52, { on: false, flicker: 'dying', intensity: 2.6, range: 8 });
  const eDoor = new Door(a, { x: 1, z: -48, axis: 'x', hinge: -1, swing: -1, mat: 'woodDark', w: 0.95 }); a.props.electricDoor = eDoor;
  { const p1 = P.pipe(7.6, 'x', 0.07); p1.position.set(1, 2.5, -55.5); a.add(p1); const p2 = P.pipe(7.6, 'x', 0.05); p2.position.set(1, 2.2, -55.6); a.add(p2); }
  { const t = P.table(1.6, 0.7, 0.8, ['wood', 0xaa9a88]); t.position.set(-1.8, 0, -54.5); a.add(t); a.addCol(-2.6, 0, -54.9, -1.0, 0.85, -54.1, { occ: 0.3 }); const c = P.chair({ fallen: 0.8 }); c.position.set(-1, 0, -52.5); a.add(c); const barrel2 = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.3, 0.9, 8), mat('rust')); barrel2.position.set(3.8, 0.45, -54.8); a.add(barrel2); a.addCol(3.5, 0, -55.1, 4.1, 0.9, -54.5, { occ: 0.3 }); }
  const bpl = P.signPlate(['MAIN BREAKER', 'GUARD POST + ELEVATOR'], 0.7, 0.2, { bg: '#c0b890', size: 15, pw: 192 }); bpl.position.set(1, 1.95, -55.88); a.add(bpl);
  const breaker = addBreaker(a, { x: 1, y: 1.3, z: -55.8, ry: 0, label: 'Включить питание', onThrow: () => G.onGuardPower && G.onGuardPower() }); a.props.breaker = breaker;
  // ---------------- elevator (surface cabin) ----------------
  const shaftX = 12;
  a.wall(12, -41, 18, -41, { h: 3.2, mat: 'concreteDark', t: 0.3 }); a.wall(12, -37, 18, -37, { h: 3.2, mat: 'concreteDark', t: 0.3 }); a.wall(18, -41, 18, -37, { h: 3.2, mat: 'concreteDark', t: 0.3 });
  a.ceiling(14, -41, 18, -37, 3.2, 'concreteDark'); // starts at the guard-room wall: x 12–14 is under the guard-room ceiling (was laid twice)
  a.floor(14, -41, 18, -37, { mat: 'concrete', surface: 'metal' }); a.floorZone(12, -41, 14, -37, { surface: 'metal' });
  a.box(13.6, 0.0, -39, 3.0, 0.012, 3.0, ['metal', 0x8a8a80], { texel: 1.5, cast: false }); // steel plate over the lobby tiles, as in the cabin below
  const cabin = buildCabin(a, 13.6, -39, { flicker: 'slow' }); a.props.cabin = cabin; cabin.lamp.setOn(false);
  { // call station: a steel post bolted to the floor beside the elevator, the lever on top, a small plate
    const post = new THREE.Group(); post.position.set(11.72, 0, -36.62); a.add(post);
    const pm = mat('metalDark', { color: 0x5a6058 });
    const pb = (w, h, d, x, y, z, m) => { const q = new THREE.Mesh(boxGeo(w, h, d, 1), m); q.position.set(x, y, z); q.castShadow = true; q.receiveShadow = true; post.add(q); return q; };
    pb(0.34, 0.02, 0.34, 0, 0.01, 0, pm); pb(0.14, 1.06, 0.14, 0, 0.55, 0, pm); pb(0.26, 0.1, 0.2, 0, 1.11, 0, mat('metal', { color: 0x7a8078 }));
    const cp = P.signPlate(['CALL'], 0.12, 0.06, { bg: '#d8c860', fg: '#1a1600', size: 20, pw: 64 }); cp.position.set(-0.072, 0.92, 0); cp.rotation.y = -Math.PI / 2; post.add(cp);
    a.addCol(11.55, 0, -36.79, 11.89, 1.2, -36.45, { occ: 0.1, view: false });
  }
  const callLever = addLever(a, { x: 11.72, y: 1.2, z: -36.62, ry: -Math.PI / 2, label: 'Вызвать лифт', color: 0x3a6aa0, once: true, canUse: () => G.state.power.guard, onDenied: () => G.sub('Нет питания.', null, 2), onThrow: () => G.onElevatorCall && G.onElevatorCall() });
  a.props.callLever = callLever;
  cabin.addLevers({ down: () => G.onElevatorDown && G.onElevatorDown(), canDown: () => !!G.elevatorReady });
  cabin.downLever.it.enabled = false; a.props.downLever = cabin.downLever;
  // ---------------- documents on guard desk ----------------
  G.itemsSys.pickup(a, 'guard_log', placeItem(G, a, 'guard_log', -7.6, 0.77, -33.1, 0.4), { examine: true });
  G.itemsSys.pickup(a, 'plan', placeItem(G, a, 'plan', -6.4, 0.77, -33.0, -0.3), {});
  G.itemsSys.pickup(a, 'GUARD', placeItem(G, a, 'GUARD', -5.7, 0.77, -33.15), {});
  G.itemsSys.pickup(a, 'guard_note', placeItem(G, a, 'guard_note', -4.0, 1.12, -37.5, 0.1), {});
  // ---------------- zones ----------------
  const outdoorAmb = { rain: { vol: 0.5 }, wind: { vol: 0.28 }, forest: { vol: 0.35 } };
  a.zone([-1.1, 0, -1.5], [1.1, 2, 2.5], { name: 'car', reverb: 'car', wet: 0.3, amb: { rain: { vol: 0.5, lp: 1500 }, wind: { vol: 0.12, lp: 700 } }, mood: CARM, rain: 1, priority: 30 });
  a.props.carZone = a.zones[a.zones.length - 1];
  a.zone([-70, -1, -35], [70, 14, 40], { name: 'outdoors', reverb: 'outdoor', wet: 0.25, amb: outdoorAmb, mood: NIGHT, rain: 1, outdoors: true, priority: 0 });
  a.zone([-14, -1, -48], [14, 4, -32.3], { name: 'lobby', reverb: 'tile', wet: 0.45, amb: { roomtone: { vol: 0.5 }, rainSoft: { vol: 0.3, lp: 1200 }, hum: { vol: 0.0 } }, mood: IN, priority: 5 });
  a.zone([-3, -1, -56], [5, 4, -48], { name: 'electric', reverb: 'small', wet: 0.4, amb: { roomtone: { vol: 0.5 }, rainSoft: { vol: 0.1, lp: 700 } }, mood: IN, priority: 8 });
  a.zone([12.1, -1, -41], [18, 4, -37], { name: 'cabin', reverb: 'elevator', wet: 0.55, amb: { roomtone: { vol: 0.4 }, hum: { vol: 0.06 } }, mood: IN, priority: 9 });
  a.zone([-14, -1, -32.3], [14, 6, -31], { name: 'doorway', reverb: 'tile', wet: 0.4, amb: { rainSoft: { vol: 0.5, lp: 2500 }, roomtone: { vol: 0.3 } }, mood: NIGHT, rain: 0.6, priority: 6 });
  a.spawn('car', 0, 0, 0, 0); a.spawn('gate', 0, 0, -6, 0); a.spawn('lobby', 2.6, 0, -34, 0); a.spawn('cabin', 13.0, 0, -39, Math.PI / 2);
  a.spawn('dawn', 9, 0, -24, Math.PI * 0.0);
  // ---------------- surface dressing: mud, puddles, tyre-wet asphalt, stained facade, grimy lobby ----------------
  dressGround(a, -3.1, -31, 3.1, 19, ['puddle', 'blotch', 'smear', 'blotchL', 'debris'], 14, { seed: 51, size: 2.0, y: 0 });
  dressGround(a, -12, -31, -3.4, -9.5, ['puddle', 'prints', 'blotch', 'debris', 'blotchL'], 16, { seed: 52, size: 2.4, y: -0.02 }); dressGround(a, 3.4, -31, 12, -9.5, ['puddle', 'prints', 'blotch', 'debris', 'blotchL'], 16, { seed: 53, size: 2.4, y: -0.02 });
  dressGround(a, -16, -8.5, 16, 6, ['puddle', 'blotch', 'debris', 'prints'], 10, { seed: 54, size: 2.6, y: -0.02 });
  wallDecals(a, { axis: 'x', fixed: -32, dir: 1, a0: -13.8, a1: 13.8 }, ['stainV', 'stainV', 'rustV', 'crack', 'mold', 'peel', 'blotch'], 22, { h: 5.4, inset: 0.215, size: 2.0, seed: 55, gaps: [{ at: 2.6, w: 2.4 }, { at: -7, w: 5.4 }] });
  wallDecals(a, { axis: 'z', fixed: -14, dir: -1, a0: -47.8, a1: -32.2 }, ['stainV', 'rustV', 'crack', 'mold', 'blotch'], 6, { h: 5.4, inset: 0.215, size: 2.0, seed: 56 }); wallDecals(a, { axis: 'z', fixed: 14, dir: 1, a0: -47.8, a1: -32.2 }, ['stainV', 'rustV', 'crack', 'mold', 'blotch'], 6, { h: 5.4, inset: 0.215, size: 2.0, seed: 57, gaps: [{ at: -39, w: 5.4 }] });
  dressRoom(a, -13.7, -47.7, 13.7, -32.3, { style: 'tile', seed: 58, inset: 0.07, h: 3.2, density: 1.3, patches: 5, gaps: { s: [{ at: 2.6, w: 1.8 }, { at: -7, w: 5.4 }], n: [{ at: 1, w: 1.6 }] } });
  dressRoom(a, -3, -56, 5, -48, { style: 'concrete', seed: 59, h: 3.0, gaps: { s: [{ at: 1, w: 1.7 }] } });
  yield; furnishGround(G, a); yield;
  yield* a.bakeSteps();
  return a;
}

export function placeItem(G, a, key, x, y, z, ry = 0) {
  const def = G.itemsSys.defOf(key); const m = G.itemsSys.makeMesh(def); return P.restOn(a.group, m, x, y, z, ry); // lowest point 1 mm above the surface
}
