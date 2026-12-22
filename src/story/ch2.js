// Chapter II — The Record: administrative wing (5), the phone with name moment N1 (6), the world starts to change.
import * as THREE from 'three';
import { V } from './story.js';
import { CANCEL } from '../game.js';
import { ADMIN_MOOD } from '../world/areas/admin.js';
import { addPhone } from '../interaction/devices.js';
import { meshesIn, trisIn, surfaceBelow, floorFree } from '../world/surfaces.js';

export function register(S) {
  // ======================= 5. administrative wing =======================
  S.register(5, async (G) => {
    const a = G.world.ensure('admin'); G.world.show('admin'); S.prep(5); S.equip(); G.ui.setHudVisible(true); G.hands.setVisible(true);
    G.world.zoneLock = null; G.world.setMood(ADMIN_MOOD); G.setFear(0.25); G.player.moveLocked = G.player.lookLocked = false;
    if (S.unplaced || !G.fired('arrivedAdmin')) G.player.teleport(...Object.values(a.spawns.corridor).slice(0, 3), a.spawns.corridor.yaw);
    G.world.refresh(); S.startWeather();
    // hint: a lamp flickers and a faint sound comes from the next place to search
    const heard = (k) => G.state.tapes[k], all3 = () => heard('LOG1') && heard('LOG2') && heard('LOG3');
    const targets = () => !G.has('LOG1') && !heard('LOG1') ? { p: a.center('O', 1.2), snd: 'drawer' } : !G.has('LOG2') && !heard('LOG2') ? { p: a.center('R', 1.2), snd: 'paper' } : { p: a.center('K', 1.2), snd: 'clang' };
    S.hint(() => all3() || (G.has('LOG1') && G.has('LOG2') && G.has('LOG3')), () => {
      const t = targets(); G.audio.play(t.snd, { pos: t.p, vol: 0.45, ref: 2 });
      const l = a.lamps.filter((q) => q.on && q.pos.distanceTo(t.p) < 7).sort((p1, p2) => p1.pos.distanceTo(t.p) - p2.pos.distanceTo(t.p))[0];
      if (l) { const m = l.mode; l.mode = 'bad'; l.stutter = 1.2; setTimeout(() => { l.mode = m; }, 2500); }
    }, 55, 38);
    // all three of her tapes heard: ten seconds later the power fails (scene 6)
    await G.until(all3);
    await G.wait(10);
    G.story.go(6);
  });

  // ======================= 6. the phone =======================
  S.register(6, async (G) => {
    const a = G.world.ensure('admin'); G.world.show('admin'); S.prep(6); S.equip(); G.ui.setHudVisible(true);
    if (S.unplaced) { G.world.zoneLock = null; G.world.setMood(ADMIN_MOOD); const sp = a.spawns.corridor; G.player.teleport(sp.x, sp.y, sp.z, sp.yaw); G.world.refresh(); S.startWeather(); }
    let answered = false, lampDone = false;
    // ---------- the blackout: every lamp and the flashlight die for four seconds; when the light comes back, Daniel is
    // facing the nearest clear patch of floor and a telephone stands there at his feet, ringing ----------
    if (!a.props.floorPhone && !G.fired('phoneDone')) await blackout(G, a);
    const ph = a.props.floorPhone || a.props.phone;
    const killLamp = () => {
      if (lampDone) return; lampDone = true; const pp = G.player.camera.position;
      const l = a.lamps.filter((q) => q.on && q.pos.y > -29.5).sort((p1, p2) => p1.pos.distanceToSquared(pp) - p2.pos.distanceToSquared(pp))[0];
      if (l) { G.audio.play('lightsOut', { vol: 0.8, pos: l.pos, ref: 2 }); G.audio.play('bulbPop', { vol: 0.5, pos: l.pos, ref: 2 }); l.setOn(false); l.mode = 'none'; l.base = 0; }
      G.flashlight.flickerFor(1.2); G.setFear(0.5); G.player.shake = 0.3;
    };
    G.onPhoneAnswer = async () => {
      answered = true; const P = G.player; G.lockControls(true);
      await G.wait(0.5); // the left hand holds the receiver to the ear (devices.js addPhone)
      const bedS = G.audio.play('static', { loop: true, vol: 0.06, bus: 'voice', reverb: 0 });
      G.audio.play('breathLow', { vol: 0.3, reverb: 0, rate: 0.9 }); await G.wait(1.4);
      await G.say('PH_01', { fx: 'phone', pan: -0.25 });
      // name moment N1
      const c1 = await G.ui.choice('Голос ждёт ответа.', 'Да. Это я, Даниэль.', 6);
      if (c1 === 'speak') { await G.say('N1_ANS', { fx: 'phone', vol: 0.8, bed: 'static' }); G.state.names.N1 = 'spoke'; G.state.nameSpoken++; G.model.noise += 1; } else { G.state.names.N1 = 'silent'; G.audio.play('breathLow', { vol: 0.25, reverb: 0 }); await G.wait(1.0); }
      G.save();
      await G.say('PH_02', { fx: 'phone', pan: -0.25, after: 0.6 });
      await G.say('PH_03', { fx: 'phone', pan: 0.3, vol: 1.15, after: 0.25 }); // the second voice: identical, a little closer
      await G.say('PH_04', { fx: 'phone', pan: -0.25, after: 0.15 });
      await G.say('PH_05', { fx: 'phone', pan: 0.3, vol: 1.2, after: 0.05, wait: false }); await G.wait(1.2);
      G.ui.subtitle('(крик)', 'Элизабет', 2.6); const sc = G.audio.play('scream', { vol: 0.8, reverb: 0, lp: 3400 }); await G.wait(2.2);
      G.audio.play('phoneDead', { vol: 0.7 }); if (bedS) bedS.stop(0.05); G.hands.pose('R', G.flashlight.on ? 'flash' : 'carry');
      G.lockControls(false); await G.wait(0.6); killLamp();
    };
    await G.wait(G.fired('phoneSpawned') ? 0.25 : 1.5); ph.ring(); // after the blackout it rings as soon as the light is back
    // ringing continues for a while whether or not the player answers
    const t0 = G.time;
    await G.until(() => answered || G.time - t0 > 32);
    if (!answered) { ph.stopRing(); await G.wait(0.6); killLamp(); }
    else await G.until(() => lampDone);
    G.fire('phoneDone'); G.setFear(0.45);
    // ---------- the environment starts to change when the player isn't looking ----------
    const ext = a.props.ext, P = G.player, pt = (x, y, z) => a.W(x, y, z);
    const unseen = (point, minDist = 5, cos = 0.35) => P.camera.position.distanceTo(point) > minDist && !P.sees(point, { cos, maxDist: 120, los: false });
    const away = (ids) => !a.inRect(ids, P.pos);
    const changes = [ // each only when the player can't see it happen (and is not in a room it would close off)
      { id: 'ext', delay: 4, test: () => unseen(pt(-37.3, 1.4, -65.9), 6, 0.3), run: () => a.reveal() },
      { id: 'office', delay: 12, test: () => away(['O2', 'O']) && unseen(pt(-12.6, 1.2, -40), 4, 0.25), run: () => a.vanish('o2') },
      { id: 'chair', delay: 20, test: () => unseen(a.props.moveChair.getWorldPosition(new THREE.Vector3()), 4, 0.3) && unseen(pt(-37.9, 0.6, -43.2), 4, 0.3), run: () => { const c = a.props.moveChair; c.rotation.set(0, -Math.PI / 2 + 0.3, 0); c.position.set(-37.9, 0, -43.2); } },
      { id: 'barr', delay: 28, test: () => away('SUP') && unseen(pt(-17, 1.2, -59.4), 4, 0.3), run: () => a.vanish('sup') },
      { id: 'crate', delay: 36, test: () => unseen(a.props.moveCrate.getWorldPosition(new THREE.Vector3()), 4, 0.3) && unseen(pt(-14.2, 0.4, -60.15), 4, 0.3), run: () => { a.props.moveCrate.position.set(-14.2, a.props.moveCrate.position.y, -60.15); if (a.props.moveCrateCol) { a.refit(a.props.moveCrateCol); G.world.refresh(); } } },
      { id: 'newdoor', delay: 44, test: () => unseen(pt(-28, 1.2, -32), 5, 0.3), run: () => a.appear('newdoor') },
    ];
    let clock = 0; const done = {};
    const stopW = S.watch((dt) => { clock += dt; for (const c of changes) { if (done[c.id] || clock < c.delay) continue; if (c.test()) { done[c.id] = true; try { c.run(); } catch (e) { console.error(e); } G.fire('env_' + c.id); } } });
    // build the medical wing in the background while the player walks the long corridor
    S.watch(() => { if (P.pos.x < -50 && !G.world.areas.medical && G.world.builders.medical) { try { G.world.ensure('medical'); } catch (e) { console.error(e); } } });
    S.hint(() => a.inRect('STAIRS', P.pos), () => { const pp = G.player.camera.position; const l = (a.props.extLamps || []).filter((q) => q.on).sort((p1, p2) => p1.pos.distanceTo(pp) - p2.pos.distanceTo(pp))[0]; G.audio.play('metalCreak', { vol: 0.4, pos: a.props.ext.visible ? a.W(-80, 1.5, -39) : a.W(-37.3, 1.5, -64), ref: 3 }); if (l) { l.stutter = 1; } }, 70, 40);
    await G.until(() => P.pos.x < -86 && P.pos.y < -33);
    G.fire('arrivedMed'); G.story.go(7);
  });
}

// something the player can use (a locker door left open, a drawer) between his eyes and the spot would take the E press
// instead of the phone
function interBlocked(G, e, p) {
  const W = G.world, ms = []; for (const it of W.inter) { if (!it.enabled || !it.area.group.visible) continue; for (const m of it.hit) ms.push(m); }
  if (!ms.length) return false; const d = p.clone().sub(e), L = d.length(); W.raycaster.set(e, d.normalize()); W.raycaster.far = Math.max(0.01, L - 0.08);
  const hit = W.raycaster.intersectObjects(ms, false).length > 0; W.raycaster.far = Infinity; return hit;
}
// a clear patch of floor next to the player (no furniture, nothing lying there, in view): world position + floor height.
// The search is spread over frames (a few ms each), so the picture and the sound never stall
async function clearFloorNear(G, a) {
  const P = G.player, W = G.world, e = P.camera.position, fy = G.world.groundAt(P.pos.x, P.pos.z, P.pos.y + 0.3) ?? P.pos.y;
  const meshes = meshesIn(a.group, { x0: P.pos.x - 1.6, x1: P.pos.x + 1.6, z0: P.pos.z - 1.6, z1: P.pos.z + 1.6 }, fy - 0.2, fy + 1.2);
  const f = P.flatForward.clone(), best = []; let t0 = performance.now();
  const gen = trisIn(meshes, [{ x0: P.pos.x - 1.5, x1: P.pos.x + 1.5, z0: P.pos.z - 1.5, z1: P.pos.z + 1.5, y0: fy - 0.12, y1: fy + 0.92 }]); let step;
  while (!(step = gen.next()).done) if (performance.now() - t0 > 3) { await G.wait(0); t0 = performance.now(); }
  const tris = step.value[0];
  for (const d of [0.85, 0.7, 1.0, 1.2]) for (let i = 0; i < 24; i++) {
    if (performance.now() - t0 > 4) { await G.wait(0); t0 = performance.now(); }
    const ang = (i / 24) * Math.PI * 2, c = Math.cos(ang), s = Math.sin(ang), x = P.pos.x + (f.x * c - f.z * s) * d, z = P.pos.z + (f.x * s + f.z * c) * d;
    if (!floorFree(W, x, z, fy, 0.24)) continue;
    let ok = true; for (const [dx, dz] of [[0, 0], [0.17, 0], [-0.17, 0], [0, 0.17], [0, -0.17], [0.12, 0.12], [-0.12, -0.12], [0.12, -0.12], [-0.12, 0.12]]) {
      const h = surfaceBelow(tris, x + dx, fy + 0.9, z + dz, fy - 0.1); if (!h || Math.abs(h.y - fy) > 0.012 || h.up < 0.95) { ok = false; break; } }
    if (!ok || W.rayBlocked(e, new THREE.Vector3(x, fy + 0.15, z)) || interBlocked(G, e, new THREE.Vector3(x, fy + 0.1, z))) continue;
    best.push({ x, z, y: fy, cost: Math.min(ang, Math.PI * 2 - ang) + Math.abs(d - 0.85) * 0.8 });
  }
  best.sort((p, q) => p.cost - q.cost); return best[0] || null;
}
async function blackout(G, a) {
  const P = G.player, W = G.world; P.moveLocked = true;
  G.audio.play('powerDown', { vol: 0.9 }); G.audio.play('lightsOut', { vol: 0.85 });
  const lit = a.lamps.filter((l) => l.on); for (const l of a.lamps) l.setOn(false);
  G.flashlight.forceOff = true; G.setFear(0.6); P.shake = Math.max(P.shake || 0, 0.15);
  await G.ui.fade(1, 0.22); // nothing to see at all: not the lamps, not the flashlight
  G.audio.play('breathScared_0', { vol: 0.45 });
  const search = clearFloorNear(G, a).catch((e) => { if (e !== CANCEL) console.error(e); return null; });
  await G.wait(1.5);
  // while it is dark: the phone appears on the nearest clear floor, and Daniel turns toward it
  const spot = (await search) || (() => { const f = P.flatForward; return { x: P.pos.x + f.x * 0.7, z: P.pos.z + f.z * 0.7, y: P.pos.y }; })();
  const yawTo = Math.atan2(-(spot.x - P.pos.x), -(spot.z - P.pos.z));
  const ph = addPhone(a, { x: spot.x - a.origin.x, y: spot.y - a.origin.y, z: spot.z - a.origin.z, ry: yawTo + Math.PI, deadText: 'Провод оборван.', onAnswer: async (st) => { if (G.onPhoneAnswer) await G.onPhoneAnswer(st); } });
  ph.it.label = () => (ph.ringing ? 'Ответить на звонок' : 'Телефон'); a.props.floorPhone = ph; G.world.refresh && G.world.refresh();
  if (a.props.phone && a.props.phone !== ph) a.props.phone.ringing = false;
  const dist = Math.hypot(spot.x - P.pos.x, spot.z - P.pos.z), pt = Math.max(-1.15, -Math.atan2(P.camera.position.y - spot.y - 0.08, dist)); // looking right at it
  const y0 = P.yaw, p0 = P.pitch, dy = Math.atan2(Math.sin(yawTo - y0), Math.cos(yawTo - y0));
  await new Promise((res) => { let t = 0; const off = G.addTicker((dt) => { t += dt; const k = Math.min(1, t / 0.9), e = k * k * (3 - 2 * k); P.yaw = y0 + dy * e; P.pitch = p0 + (pt - p0) * e; if (k >= 1) { off(); res(); } }); });
  await G.wait(0.9);
  // the power comes back
  G.audio.play('powerUp', { vol: 0.8 }); for (const l of lit) { l.setOn(true); l.stutter = 0.6; }
  G.flashlight.forceOff = false;
  G.ui.fade(0, 0.18); await G.wait(0.35);
  P.moveLocked = false; G.fire('phoneSpawned');
}
