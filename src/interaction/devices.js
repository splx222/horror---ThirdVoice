// Operable devices: levers, buttons, breaker boxes, drawers, cabinets, lockers (hide spots), phones.
import * as THREE from 'three';
import * as P from '../world/props.js';
import { boxGeo, mat, flat } from '../engine/textures.js';
import { fillLocker } from '../world/clutter.js';

const ease = (t) => t * t * (3 - 2 * t);
export function tween(G, dur, fn) { return new Promise((res) => { let t = 0; const stop = G.addTicker((dt) => { t += dt; const k = Math.min(1, t / dur); fn(ease(k)); if (k >= 1) { stop(); res(); } }); }); }

export function addLever(area, o) { // {x,y,z,ry,label,color,onThrow,once,sound}
  const G = area.world.G; const m = P.leverMesh(o.color); m.position.set(o.x, o.y, o.z); m.rotation.y = o.ry ?? 0; area.group.add(m);
  const pivot = m.userData.pivot; pivot.rotation.x = o.thrown ? 0.7 : -0.7; const st = { thrown: !!o.thrown, busy: false, mesh: m, pivot };
  const it = area.interact({
    obj: m, radius: 0.6, hitbox: [0.3, 0.55, 0.3, 0, 0.25, 0], label: () => (typeof o.label === 'function' ? o.label(st) : o.label ?? 'Рычаг'),
    can: o.can,
    onUse: async () => {
      if (st.busy) return; if (o.canUse && !o.canUse(st)) { G.audio.play('denied', { vol: 0.3, pos: m.getWorldPosition(new THREE.Vector3()) }); if (o.onDenied) o.onDenied(); return; }
      st.busy = true; const to = st.thrown ? -0.7 : 0.7, from = pivot.rotation.x;
      await tween(G, 0.35, (k) => { pivot.rotation.x = from + (to - from) * k; }); st.thrown = !st.thrown;
      G.audio.play(o.sound ?? 'leverClunk', { pos: m.getWorldPosition(new THREE.Vector3()), vol: 0.8, rand: 0.05 });
      if (o.once) it.enabled = false; st.busy = false; if (o.onThrow) o.onThrow(st.thrown, st);
    },
  });
  const _lv = new THREE.Vector3(); it.anchor = () => pivot.localToWorld(_lv.set(0, 0.32, 0).clone()); it.reachDist = 0.6; it.hold = 0.8; it.holdMin = 0.55;
  st.it = it; return st;
}
export function addButton(area, o) { // {x,y,z,ry,color,label,onPress,r}
  const G = area.world.G; const b = P.button(o.color ?? 0xaa2020, o.r ?? 0.04); b.position.set(o.x, o.y, o.z); b.rotation.y = o.ry ?? 0; area.group.add(b);
  const st = { mesh: b, busy: false };
  st.it = area.interact({
    obj: b, radius: 0.5, hitbox: [0.18, 0.18, 0.12, 0, 0, 0.03], label: o.label ?? 'Нажать', can: o.can,
    onUse: async () => {
      if (st.busy) return; if (o.canUse && !o.canUse()) { G.audio.play('denied', { vol: 0.3, pos: b.getWorldPosition(new THREE.Vector3()) }); return; }
      st.busy = true; const cap = b.userData.cap; cap.position.z = 0.0; G.audio.play(o.sound ?? 'switch', { pos: b.getWorldPosition(new THREE.Vector3()), vol: 0.7 });
      await G.wait(0.15); cap.position.z = 0.02; st.busy = false; if (o.onPress) o.onPress(st);
    },
  });
  st.it.reachDist = 0.55; st.it.holdMin = 0.45; st.it.hold = 0.7;
  return st;
}
// wall breaker box with a lever. o: {x,y,z,ry,label,onThrow,tag}
export function addBreaker(area, o) {
  const G = area.world.G; const bx = P.breakerBox(); bx.position.set(o.x, o.y, o.z); bx.rotation.y = o.ry ?? 0; area.group.add(bx);
  const lever = bx.userData.lever; const st = { on: false, busy: false, mesh: bx };
  st.it = area.interact({
    obj: bx, radius: 0.9, hitbox: [0.6, 0.8, 0.5, 0, 0, 0.1], label: () => (st.on ? 'Рубильник включён' : o.label ?? 'Включить питание'), can: o.can,
    onUse: async () => {
      if (st.busy || st.on) return; st.busy = true; const from = lever.rotation.x, to = -0.75;
      await tween(G, 0.5, (k) => { lever.rotation.x = from + (to - from) * k; });
      G.audio.play('breaker', { pos: bx.getWorldPosition(new THREE.Vector3()), vol: 1 }); G.player.shake = 0.3; st.on = true; st.busy = false; st.it.enabled = false; if (o.onThrow) o.onThrow(st);
    },
  });
  { const _bv = new THREE.Vector3(); st.it.anchor = () => lever.localToWorld(_bv.set(0, 0.18, 0.02).clone()); } st.it.reachDist = 0.6; st.it.hold = 1.1; st.it.holdMin = 0.7;
  return st;
}
// drawer that slides out (for cabinets, desks). returns {open(), close(), isOpen}
export const drawerOpen = (d) => !!(d.userData.drawer && d.userData.drawer.k > 0.45);
// a drawer (a Group, or an empty proxy that moves instanced meshes through userData.onMove) slides out along its own +z
export function drawerBehavior(area, drawerObj, o = {}) {
  if (drawerObj.userData.drawer) return drawerObj.userData.drawer;
  const G = area.world.G; const fr = drawerObj.userData.front, dist = o.dist ?? drawerObj.userData.dist ?? (drawerObj.userData.depth ? Math.min(0.42, drawerObj.userData.depth * 0.72) : 0.4);
  const p0 = drawerObj.position.clone(), dir = new THREE.Vector3(0, 0, 1).applyQuaternion(drawerObj.quaternion), st = { open: false, busy: false, k: 0 };
  drawerObj.userData.drawer = st;
  st.set = (k) => { st.k = k; drawerObj.position.copy(p0).addScaledVector(dir, dist * k); if (drawerObj.userData.onMove) drawerObj.userData.onMove(); };
  st.it = area.interact({
    obj: drawerObj, radius: 0.5, hitbox: o.hitbox ?? (fr ? [fr[0], fr[1], 0.12, 0, 0, 0.05] : [0.5, 0.3, 0.2, 0, 0, 0.08]), label: () => (st.open ? 'Закрыть ящик' : 'Выдвинуть ящик'),
    onUse: async () => {
      if (st.busy) return; st.busy = true; const from = st.k, to = st.open ? 0 : 1;
      G.audio.play('drawer', { pos: drawerObj.getWorldPosition(new THREE.Vector3()), vol: 0.5, rand: 0.1 });
      await tween(G, 0.55, (k) => st.set(from + (to - from) * k)); st.open = !st.open; st.busy = false;
      if (st.open && o.onOpen) o.onOpen(st);
    },
  });
  { const _dv = new THREE.Vector3(); st.it.anchor = () => drawerObj.localToWorld(_dv.set(0, 0.03, 0.09).clone()); } st.it.reachDist = 0.62; st.it.hold = 0.9; st.it.holdMin = 0.6;
  return st;
}
// a small hinged door (cabinet, wardrobe, cupboard): pivot = Group at the hinge edge, the leaf extends toward local
// +x (side +1) or -x (side -1) from it, front = +z; userData.hinge = { side, w, h, metal }
export function hingeBehavior(area, pivot, o = {}) {
  if (pivot.userData.hingeSt) return pivot.userData.hingeSt;
  const G = area.world.G, hg = pivot.userData.hinge, side = hg.side, w = hg.w, h = hg.h, r0 = pivot.rotation.y, max = o.max ?? hg.max ?? 1.75, st = { open: false, busy: false, k: 0 };
  pivot.userData.hingeSt = st;
  st.set = (k) => { st.k = k; pivot.rotation.y = r0 - side * max * k; };
  st.it = area.interact({
    obj: pivot, radius: 0.6, hitbox: [w, h, 0.06, side * w / 2, hg.y0 ?? h / 2, 0.02], label: () => (st.open ? 'Закрыть дверцу' : 'Открыть дверцу'),
    onUse: async () => {
      if (st.busy) return; st.busy = true; const from = st.k, to = st.open ? 0 : 1; const p = pivot.getWorldPosition(new THREE.Vector3());
      G.audio.play(hg.metal ? 'metalCreak' : 'doorCreak_1', { pos: p, vol: hg.metal ? 0.22 : 0.3, rate: hg.metal ? 1.7 : 1.5, rand: 0.1 }); G.audio.play('click', { pos: p, vol: 0.25 });
      await tween(G, 0.6, (k) => st.set(from + (to - from) * k)); st.open = !st.open; st.busy = false;
    },
  });
  if (hg.ajar) st.set(hg.ajar);
  { const _dv = new THREE.Vector3(); st.it.anchor = () => pivot.localToWorld(_dv.set(side * w * 0.85, hg.handleY ?? (hg.y0 ?? h / 2), 0.04).clone()); } st.it.reachDist = 0.6; st.it.hold = 0.9; st.it.holdMin = 0.6;
  return st;
}
export function addLocker(area, o) { // {x,z,ry,color,hide:true,id,contents(Object3D),onOpen}
  const G = area.world.G; const L = P.locker({ color: o.color }); L.group.position.set(o.x, o.y ?? 0, o.z); L.group.rotation.y = o.ry ?? 0; area.group.add(L.group);
  const st = { open: false, busy: false, group: L.group, door: L.door, hidden: false };
  if (!o.onOpen && !o.contents) (area.lockers ||= []).push(st); // may creak open by itself (story/roomscares.js)
  if (o.contents) { o.contents.position.set(0, 0.0, 0); L.group.add(o.contents); }
  const worldPos = () => L.group.getWorldPosition(new THREE.Vector3());
  // collider so the player can't walk through (axis-aligned approx)
  const q = area.origin, hw = 0.3; const rot = Math.round(((o.ry ?? 0) / (Math.PI / 2))) % 2 !== 0;
  area.addCol(o.x - (rot ? 0.3 : hw), 0, o.z - (rot ? hw : 0.3), o.x + (rot ? 0.3 : hw), 1.9, o.z + (rot ? hw : 0.3), { occ: 0.3, view: true, tag: 'locker' });
  st.it = area.interact({
    obj: L.group, radius: 0.7, hitbox: [0.5, 1.9, 0.6, 0, 0.95, 0.1], label: () => (st.hidden ? 'Выйти' : st.open ? (o.hide ? 'Спрятаться' : 'Закрыть шкафчик') : 'Открыть шкафчик'),
    onUse: async () => {
      if (st.busy) return;
      if (st.hidden) { await st.leave(); return; }
      if (!st.open) { st.busy = true; G.audio.play('doorCreak_1', { pos: worldPos, vol: 0.35, rate: 1.3 }); await tween(G, 0.55, (k) => { L.door.rotation.y = -1.9 * k; }); st.open = true; st.busy = false; if (o.onOpen) o.onOpen(st); return; }
      if (o.hide) { await st.enter(); return; }
      st.busy = true; await tween(G, 0.45, (k) => { L.door.rotation.y = -1.9 * (1 - k); }); G.audio.play('doorClose', { pos: worldPos, vol: 0.4, rate: 1.4 }); st.open = false; st.busy = false;
    },
  });
  { const _lv = new THREE.Vector3(); st.it.anchor = () => L.door.localToWorld(_lv.set(0.38, 1.0, 0.05).clone()); } st.it.reachDist = 0.62; st.it.hold = 0.75; st.it.holdMin = 0.5; st.it.skipReach = () => st.hidden;
  // opening: step in front of the locker first (from the side its walls hide the shelf)
  st.it.standAt = () => (st.open ? null : worldPos().addScaledVector(new THREE.Vector3(0, 0, 1).applyAxisAngle(new THREE.Vector3(0, 1, 0), o.ry ?? 0), 0.78));
  // stepping inside: no fade — Daniel walks into the locker, turns, and pulls the door shut behind him
  const outDir = () => new THREE.Vector3(0, 0, 1).applyAxisAngle(new THREE.Vector3(0, 1, 0), o.ry ?? 0);
  const faceOut = (o.ry ?? 0) + Math.PI;
  st.enter = async () => {
    st.busy = true; const P0 = G.player, wp = worldPos(); st.prev = { x: P0.pos.x, z: P0.pos.z, yaw: P0.yaw };
    G.lockControls(true); P0.crouching = true; const from = P0.pos.clone(), y0 = P0.yaw; let dy = faceOut - y0; dy = Math.atan2(Math.sin(dy), Math.cos(dy));
    await tween(G, 0.95, (k) => { P0.pos.x = from.x + (wp.x - from.x) * k; P0.pos.z = from.z + (wp.z - from.z) * k; P0.yaw = y0 + dy * Math.max(0, (k - 0.35) / 0.65); P0.vel.set(0, 0, 0); });
    P0.pos.set(wp.x, wp.y, wp.z); P0.yaw = faceOut; P0.hidden = { yaw: faceOut };
    G.audio.play('doorClose', { pos: worldPos, vol: 0.3, rate: 1.5 }); await tween(G, 0.5, (k) => { L.door.rotation.y = -1.9 + 1.78 * k; });
    G.lockControls(false); st.open = true; st.hidden = true; st.busy = false; st.id = o.id; G.hiding = { id: o.id || 'locker', spot: st }; G.hideInter = st.it; G.model.hiding[o.id || 'locker'] = (G.model.hiding[o.id || 'locker'] || 0) + 1; G.onHide && G.onHide(st, true);
  };
  st.leave = async () => {
    st.busy = true; const P0 = G.player, wp = worldPos(), out = outDir(); G.lockControls(true);
    G.audio.play('doorCreak_1', { pos: worldPos, vol: 0.3, rate: 1.4 }); await tween(G, 0.4, (k) => { L.door.rotation.y = -0.12 - 1.78 * k; });
    P0.hidden = null; const from = P0.pos.clone(), to = new THREE.Vector3(wp.x + out.x * 0.85, wp.y, wp.z + out.z * 0.85);
    await tween(G, 0.7, (k) => { P0.pos.x = from.x + (to.x - from.x) * k; P0.pos.z = from.z + (to.z - from.z) * k; P0.vel.set(0, 0, 0); if (k > 0.6) P0.crouching = false; });
    P0.crouching = false; G.lockControls(false); st.hidden = false; st.busy = false; G.hiding = null; G.hideInter = null; G.onHide && G.onHide(st, false);
  };
  // its own things (world/clutter.js), added when the area is finished: a locker the story put something into stays as it is
  const baseN = L.group.children.length;
  if (!o.contents && !o.onOpen && !o.empty) (area._late ||= []).push(() => { if (L.group.children.length === baseN) fillLocker(area, st, L, o); });
  return st;
}
// Object3D.clone() JSON-copies userData; interactable meshes carry a circular `inter` reference, so strip it for the clone.
function cloneClean(obj) {
  const saved = []; obj.traverse((m) => { if (m.userData && m.userData.inter) { saved.push([m, m.userData.inter]); delete m.userData.inter; } });
  let c; try { c = obj.clone(); } finally { for (const [m, i] of saved) m.userData.inter = i; }
  return c;
}
// phone with cut cord. returns {ring(), stopRing(), answer()...}
export function addPhone(area, o) { // {x,y,z,ry,onAnswer,deadText}
  const G = area.world.G; const ph = P.phoneProp(); ph.position.set(o.x, o.y, o.z); ph.rotation.y = o.ry ?? 0; area.group.add(ph);
  const st = { ringing: false, mesh: ph, answered: false, ringHandle: null }; const wp = () => ph.getWorldPosition(new THREE.Vector3());
  st.it = area.interact({
    obj: ph, radius: 0.6, hitbox: [0.3, 0.2, 0.3, 0, 0.08, 0], label: () => (st.ringing ? 'Ответить на звонок' : 'Телефон'),
    onUse: async () => {
      if (st.busy) return;
      if (st.ringing) { st.busy = true; st.stopRing(); G.audio.play('phonePickup', { vol: 0.7 }); st.answered = true; const rc = ph.userData.receiver; const held = cloneClean(rc); rc.visible = false; G.hands.hold('L', held, [0, 0, -0.06], [0.2, 0, 0]); G.hands.pose('L', 'ear'); try { if (o.onAnswer) await o.onAnswer(st); } finally { G.hands.release('L'); G.hands.pose('L', 'rest'); rc.visible = true; G.audio.play('phoneHangup', { vol: 0.5, pos: wp }); } st.busy = false; return; }
      st.busy = true; G.audio.play('phonePickup', { vol: 0.5, pos: wp }); await G.sleep(500); G.sub(o.deadText ?? 'В трубке — тишина. Провод оборван.', null, 2.5); await G.sleep(1500); G.audio.play('phoneHangup', { vol: 0.5, pos: wp }); st.busy = false;
    },
  });
  st.it.reachDist = 0.6; st.it.hold = 0.9; st.it.holdMin = 0.55; st.it.reachSide = 'L'; // the left hand takes the receiver to the left ear (the right one keeps the flashlight)
  // while it rings the receiver rattles in its cradle
  const rc0 = ph.userData.receiver; let rT = 0, rOff = null; const rattle = (dt) => { rT += dt; const on = (rT % 3) < 1.6; rc0.rotation.z = on ? Math.sin(rT * 70) * 0.035 : 0; rc0.position.y = 0.12 + (on ? Math.abs(Math.sin(rT * 35)) * 0.004 : 0); };
  st.ring = () => { if (st.ringing) return; st.ringing = true; st.ringHandle = G.audio.play('phoneRing', { loop: true, pos: wp, vol: 1, ref: 2 }); rT = 0; if (!rOff) rOff = G.addTicker(rattle); };
  st.stopRing = () => { st.ringing = false; if (st.ringHandle) { st.ringHandle.stop(0.1); st.ringHandle = null; } if (rOff) { rOff(); rOff = null; } rc0.rotation.z = 0; rc0.position.y = 0.12; };
  return st;
}
