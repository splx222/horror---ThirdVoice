// Old freight elevator cabin (3x3 m), sliding doors on its west side. Built identically in the surface area and in the admin wing,
// so the descent can swap areas while the doors are closed with no visible cut.
import * as THREE from 'three';
import { mat, flat, glow, boxGeo, labelTex, labelMat } from '../engine/textures.js';
import * as P from './props.js';
import { addLever, tween } from '../interaction/devices.js';

export function buildCabin(area, cx, cz, o = {}) {
  const G = area.world.G; const g = new THREE.Group(); g.position.set(cx, 0, cz); area.group.add(g);
  const H = 2.7, mm = ['metalDark', 0x7c8478];
  const bx = (w, h, d, x, y, z, m, c) => { const b = area.box(cx + x, y, cz + z, w, h, d, m, { col: c, texel: 1.5, parent: undefined }); return b; };
  // floor / ceiling / walls (collidable)
  area.box(cx, -0.06, cz, 3.1, 0.12, 3.1, ['metal', 0x8a8a80], { texel: 1.5 });
  area.box(cx, H + 0.06, cz, 3.1, 0.12, 3.1, ['metalDark', 0x6a6e66], { texel: 1.5 });
  area.box(cx + 1.56, H / 2, cz, 0.12, H, 3.1, mm, { col: true, texel: 1.5 });
  area.box(cx, H / 2, cz - 1.56, 3.1, H, 0.12, mm, { col: true, texel: 1.5 });
  area.box(cx, H / 2, cz + 1.56, 3.1, H, 0.12, mm, { col: true, texel: 1.5 });
  // west wall: pillars either side of the door gap
  area.box(cx - 1.56, H / 2, cz - 1.35, 0.12, H, 0.5, mm, { col: true, texel: 1.5 }); area.box(cx - 1.56, H / 2, cz + 1.35, 0.12, H, 0.5, mm, { col: true, texel: 1.5 });
  area.box(cx - 1.56, H - 0.15, cz, 0.12, 0.3, 2.2, mm, { texel: 1.5 });
  // ribs
  for (const z of [-0.5, 0.5]) area.box(cx + 1.48, H / 2, cz + z, 0.06, H, 0.08, ['metal', 0x6a6a60], { cast: false });
  // doors (two sliding panels)
  const dl = new THREE.Mesh(boxGeo(0.1, 2.3, 1.1, 1.2), mat('metal', { color: 0x9a9a8a })), dr = dl.clone(); dl.castShadow = dr.castShadow = true;
  dl.position.set(cx - 1.56, 1.15, cz - 0.55); dr.position.set(cx - 1.56, 1.15, cz + 0.55); area.group.add(dl, dr);
  const doorCol = area.addCol(cx - 1.66, 0, cz - 1.1, cx - 1.46, 2.4, cz + 1.1, { occ: 1, tag: 'cabinDoor' });
  const st = { open: 0, busy: false, doorCol, dl, dr, cx, cz, moving: false };
  const setDoors = (k) => { st.open = k; dl.position.z = cz - 0.55 - k * 0.95; dr.position.z = cz + 0.55 + k * 0.95; doorCol.enabled = k < 0.6; };
  st.setDoors = setDoors; setDoors(o.open ? 1 : 0);
  st.doors = async (open, sec = 2.6, sound = true) => {
    if (sound) G.audio.play('eleDoor', { pos: area.W(cx - 1.5, 1.3, cz), vol: 0.9, rate: Math.min(1.3, 3.2 / sec) });
    const from = st.open, to = open ? 1 : 0; await tween(G, sec, (k) => setDoors(from + (to - from) * k));
  };
  // lamp + speaker + labels
  const litM = glow(0xe8e0c0, 1), offM = flat(0x303030);
  area.box(cx, H - 0.025, cz, 0.26, 0.05, 1.24, ['metalDark', 0x6a6e66], { cast: false }); // lamp housing, flush with the ceiling
  const tube = area.box(cx, H - 0.065, cz, 0.15, 0.03, 1.1, litM, { cast: false, dyn: true });
  st.lamp = area.lamp(cx, H - 0.5, cz, { color: 0xe0d8b0, intensity: 3.4, range: 7, flicker: o.flicker ?? 'slow', mesh: tube, litMat: litM, offMat: offM });
  const sp = P.speakerBox(); sp.position.set(cx + 1.0, H - 0.3, cz - 1.45); area.group.add(sp); st.speakerPos = area.W(cx + 1.0, H - 0.4, cz - 1.4);
  const spl = P.signPlate(['EMERGENCY', 'SPEAKER'], 0.3, 0.1, { bg: '#c0b060', size: 18, pw: 128 }); spl.position.set(cx + 1.0, H - 0.62, cz - 1.48); area.group.add(spl);
  const cap = P.signPlate(['FREIGHT ELEVATOR', 'CAPACITY 3000 LBS'], 0.9, 0.22, { bg: '#c8c0a0', size: 17, pw: 256 }); cap.position.set(cx + 1.488, 1.95, cz); cap.rotation.y = -Math.PI / 2; area.group.add(cap);
  // control panel on north wall, near the door
  const panel = new THREE.Group(); panel.position.set(cx - 0.8, 1.15, cz - 1.49); area.group.add(panel);
  const pb = new THREE.Mesh(boxGeo(0.7, 0.5, 0.06, 1), mat('metalDark', { color: 0x555a50 })); panel.add(pb);
  const pl1 = P.signPlate(['UP'], 0.12, 0.07, { bg: '#2a2a28', fg: '#ddd', size: 20, pw: 64 }); pl1.position.set(-0.2, 0.2, 0.04); panel.add(pl1);
  const pl2 = P.signPlate(['DOWN'], 0.16, 0.07, { bg: '#2a2a28', fg: '#ddd', size: 20, pw: 64 }); pl2.position.set(0.1, 0.2, 0.04); panel.add(pl2);
  st.panel = panel; st.addLevers = (cb) => {
    st.downLever = addLever(area, { x: cx - 0.7, y: 1.05, z: cz - 1.44, ry: 0, label: 'Рычаг «DOWN»', color: 0x3a8a3a, onThrow: cb.down, once: false, canUse: cb.canDown });
    return st;
  };
  return st;
}
