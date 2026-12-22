// Chapter III — The Imitation: medical wing (7), Experiment 34 (8), the two distributors and the seven events (9), the Echo's first appearance (10).
import * as THREE from 'three';
import { V } from './story.js';
import { TAPES } from '../data/documents.js';
import * as P3 from '../world/props.js';
import { tween } from '../interaction/devices.js';
import { runFeed, drawStatic } from '../world/feeds.js';
import { MED_MOOD, EMERGENCY_MOOD } from '../world/areas/medical.js';

// corridors of the medical wing (the nurses' hall counts): events that need the player "in the corridor" use this
let MED = null;
const inCorr = (P) => !!MED && MED.inRect(MED.props.corridors, P.pos);
const inRoom = (P, id) => !!MED && MED.inRect(id, P.pos);
const dist2 = (P, p) => Math.hypot(P.pos.x - p.x, P.pos.z - p.z);
// the long axis of the corridor the player stands in (x or z), for sounds that travel along it
const corrAxis = (P) => { const r = MED && MED.rectAt(P.pos); if (!r) return 'x'; return r.x1 - r.x0 >= r.z1 - r.z0 ? 'x' : 'z'; };

// debug jumps: if the player is not in the medical wing yet, put them there
function jumpIn(G, med) {
  MED = med;
  if (G.player.pos.x > -88 || G.player.pos.y > -33) { G.world.show('medical'); const sp = med.spawns.corridor; G.player.teleport(sp.x, sp.y, sp.z, sp.yaw); G.fire('arrivedMed'); G.world.refresh(); } else G.world.addVisible('medical');
}

export function register(S) {
  // ======================= 7. medical wing =======================
  S.register(7, async (G) => {
    const med = G.world.ensure('medical'), P = G.player; MED = med;
    if (G.fired('arrivedMed') && !S.unplaced) G.world.addVisible('medical'); else { G.world.show('medical'); const sp = med.spawns.landing; P.teleport(sp.x, sp.y, sp.z, sp.yaw); G.fire('arrivedMed'); }
    S.prep(7); S.equip(); G.ui.setHudVisible(true); G.hands.setVisible(true); G.world.zoneLock = null; G.world.setMood(MED_MOOD); G.setFear(0.3); G.lockControls(false); G.world.refresh();
    G.audio.setAmbience({ roomtone: 0.3, ventilation: 0.15 }, 3);
    // (areas behind the player are no longer unloaded: their stairs and floors must stay; far areas are simply not drawn)
    med.props.o2Door.locked = false;
    // the silhouette behind the glass of observation room 1
    const sil = med.props.silhouette, lamp = med.props.o1Lamp, glassPt = med.props.silGlass, M = med.props; let stage = 0, t2 = 0;
    S.watch((dt) => {
      const d = dist2(P, glassPt);
      if (stage === 0 && d < 13 && inCorr(P) && S.looking(glassPt, { cos: 0.8, dist: 16, los: false })) {
        stage = 1; sil.visible = true; sil.rotation.y = 0; sil.userData.rig.walk(false); sil.position.set(M.silStart[0], 0, M.silStart[1]); G.audio.play('drone', { pos: med.W(M.silStart[0], 1.5, M.silStart[1]), vol: 0.35, ref: 2 }); G.setFear(0.55);
      } else if (stage === 1) {
        t2 += dt; if (d < 4.0 || t2 > 14) { stage = 2; t2 = 0; lamp.setOn(false); G.audio.play('lightsOut', { pos: lamp.pos, vol: 0.7, ref: 2 }); sil.position.set(M.silNear[0], 0, M.silNear[1]); }
      } else if (stage === 2) {
        t2 += dt; if (t2 > 2.6) { stage = 3; sil.visible = false; lamp.setOn(true); lamp.mode = 'bad'; G.audio.play('powerUp', { pos: lamp.pos, vol: 0.4, ref: 2 }); G.fire('sil1'); G.setFear(0.4); }
      }
    });
    // diegetic hint toward observation room 2
    S.hint(() => inRoom(P, 'O2'), () => { G.audio.play('tapeHiss', { pos: med.props.recPos, vol: 0.35, ref: 1.5 }); const l = med.props.o2Lamp; if (l) { l.mode = 'bad'; l.stutter = 1.2; } }, 50, 35);
    await G.until(() => inRoom(P, 'O2'));
    G.story.go(8);
  });

  // ======================= 8. Experiment 34 =======================
  S.register(8, async (G) => {
    const med = G.world.ensure('medical'), P = G.player; jumpIn(G, med); S.prep(8); S.equip(); G.ui.setHudVisible(true); G.setFear(0.4);
    let played = false;
    G.onRecorderUse = async () => {
      if (played) return; played = true; G.hands.touch('R', med.props.recPos, 0.3); await G.wait(0.4);
      G.audio.play('tapePlay', { pos: med.props.recPos, vol: 0.6, ref: 1 }); G.sub('Эксперимент №34', null, 3.4); await G.wait(1.4);
      const motor = G.audio.play('tapeMotor', { loop: true, vol: 0.45, pos: med.props.recPos, ref: 0.8 }); const tp = TAPES.EXP34; const gaps = tp.gaps || [];
      try { for (let i = 0; i < tp.lines.length; i++) { await G.say(tp.lines[i], { pos: med.props.recPos, fx: 'reel', ref: 0.9 }); await G.wait(gaps[i] ?? 0.7); } }
      finally { if (motor) motor.stop(0.2); }
      G.audio.play('tapeStop', { pos: med.props.recPos, vol: 0.5, ref: 1 }); G.fire('exp34'); await G.wait(1.4);
      // a chair falls in the empty room next door; the real one tips over, too
      const ch = med.props.o1Chair, cp = med.props.o1ChairPos; G.audio.play('chairFall', { pos: cp, vol: 0.9, ref: 2 });
      tween(G, 0.4, (k) => { ch.rotation.z = k * 1.45; ch.position.y = k * 0.2; }); G.setFear(0.55); await G.wait(3.0);
      G.sub('Лаборатории внизу обесточены.', null, 3.2);
      G.story.go(9);
    };
    S.hint(() => played, () => { G.audio.play('tapeHiss', { pos: med.props.recPos, vol: 0.4, ref: 1.2 }); const l = med.props.o2Lamp; if (l) { l.mode = 'bad'; l.stutter = 1; } }, 35, 30);
    await G.until(() => played && G.fired('exp34'), 0);
  });

  // ======================= 9. restoring power =======================
  S.register(9, async (G) => {
    const med = G.world.ensure('medical'), P = G.player, a = med; jumpIn(G, med); S.prep(9); S.equip(); G.ui.setHudVisible(true); G.setFear(0.4);
    G.world.setMood(MED_MOOD); G.audio.setAmbience({ roomtone: 0.3, ventilation: 0.15 }, 2);
    const v = G.state.variants, W = (x, y, z) => a.W(x, y, z);
    // announcements come from the loudspeaker nearest the player, unmuffled (a PA is meant to be heard everywhere)
    const paNear = () => { const L = a.props.paSpeakers || []; let best = null, bd = 1e9; for (const q of L) { const d = q.distanceTo(P.pos); if (d < bd) { bd = d; best = q; } } return best || V(P.pos.x, P.pos.y + 2.2, P.pos.z); };
    const announce = async (id) => { const sp = paNear(); G.audio.play('chime', { pos: sp, vol: 0.55, ref: 4, occlude: false }); await G.wait(1.1); G.say(id, { pos: paNear(), fx: 'pa', wait: false, ref: 5, occlude: false, reverb: 0.45 }); };
    G.state.power = G.state.power || {};
    // ---- pulses of the installation after the first distributor ----
    let pulseT = 8;
    S.watch((dt) => { if (!G.fired('d1')) return; pulseT -= dt; if (pulseT <= 0) { pulseT = 12 + Math.random() * 6; G.audio.play('pulse', { vol: 0.5, reverb: 0.3 }); G.renderer.params.pulse = 0.7; G.flashlight.flickerFor && G.flashlight.flickerFor(0.35); } G.renderer.params.pulse = Math.max(0, (G.renderer.params.pulse || 0) - dt * 1.6); });
    // ---- distributors ----
    // the power itself is recorded by the lever (world/areas/medical.js powerOn), whatever the scene; this plays what follows.
    // early: true when the lever was thrown before this scene began (the player found the distributors on their own)
    let announced = false;
    const effects = async (n, early) => {
      const lp = (n === 1 ? a.props.d1Center : a.props.d2Center).clone().setY(a.origin.y + 1.2);
      if (!early) { G.audio.play('powerUp', { pos: lp, vol: 0.9, ref: 2 }); G.audio.play('breaker', { pos: lp, vol: 0.7, ref: 2 }); G.player.shake = Math.max(G.player.shake, 0.2); }
      if (n === 1) {
        a.props.d1Lamp.mode = 'none'; a.props.d1Lamp.base = 3;
        if (a.props.o2Monitor) runFeed(G, a.props.o2Monitor, (c) => drawStatic(c, 128, 96, 0.8), 10); G.audio.setAmbience({ roomtone: 0.25, ventilation: 0.12, machine: { vol: 0.16, lp: 900 } }, 2.5);
      } else {
        // the lab lights come on; the door itself stays shut until the Echo has shown itself (Scene 10)
        a.props.d2Lamp.setOn(true); a.props.d2Lamp.mode = 'bad'; for (const l of a.props.labLamps) { l.setOn(true); }
        G.audio.play('keycard', { pos: a.props.labDoor.center, vol: 0.6, ref: 2 });
      }
      if (!announced) { announced = true; await G.wait(early ? 2.0 : 1.2); await announce('PA_01'); }
      G.setFear(0.5);
    };
    G.onDistributor = (n) => effects(n, false);
    // switched on before this scene: the station reacts now
    for (const n of [1, 2]) if (G.fired('d' + n)) G.bg(() => effects(n, true));
    // ---- the seven events: each has its own trigger and fires once ----
    let stillT = 0, sceneT = 0, wasInRoom = null, roomExit = 0, lastEv = -99, loose = false, running = 0;
    const speed = () => Math.hypot(P.vel.x, P.vel.z);
    const behindPt = (d) => { const f = P.forward; return V(P.pos.x - f.x * d, P.pos.y + 0.1, P.pos.z - f.z * d); };
    const M = a.props, sil = M.silhouette;
    const lookAway = (p) => !S.looking(p, { cos: 0.2, dist: 60, los: false });
    const selfDoor = M.selfDoors[v.door % M.selfDoors.length];
    const evs = [
      // 1. footsteps that go on after the player stops
      { id: 'ev_steps', test: () => inCorr(P) && sceneT > 12 && stillT > 0.6, loose: () => inCorr(P) && stillT > 0.25, run: async () => {
        const f = P.forward, n = v.stepsBehind % 2 === 0 ? 4 : 3, gapA = v.stepsBehind % 2 === 0 ? 0.62 : 0.5;
        for (let i = 0; i < n; i++) { G.audio.step('tile', { pos: V(P.pos.x - f.x * (5.5 - i * 0.9), P.pos.y + 0.1, P.pos.z - f.z * (5.5 - i * 0.9)), vol: 0.8, ref: 1 }); await G.wait(gapA); }
        if (v.stepsBehind % 2 === 1) { for (let i = 0; i < 3; i++) { G.audio.step('tile', { pos: behindPt(2.4 - i * 0.5), vol: 0.9, ref: 1, rate: 1.25 }); await G.wait(0.27); } }
        G.setFear(0.55); } },
      // 2. a shadow passes behind the observation glass
      { id: 'ev_shadow', test: () => inCorr(P) && dist2(P, M.silGlass) < 5 && Math.abs(P.pos.x - M.silGlass.x) < 2.6 && S.looking(M.silGlass, { cos: 0.55, dist: 16, los: false }), loose: () => inCorr(P) && dist2(P, M.silGlass) < 7 && Math.abs(P.pos.x - M.silGlass.x) < 4 && S.looking(M.silGlass, { cos: 0.35, dist: 26, los: false }), run: async () => {
        const [p0, p1] = M.silWalk; M.o1Lamp.mode = 'dying'; sil.visible = true; sil.position.set(p0[0], 0, p0[1]); sil.rotation.y = Math.atan2(p1[0] - p0[0], p1[1] - p0[1]); const sr = sil.userData.rig; sr.walk(true, 0.52); sr.gait = 1;
        G.audio.play('wheelchair', { pos: W(p0[0], 0.5, p0[1]), vol: 0.3, ref: 2, rate: 1.4 });
        await tween(G, 2.0, (k) => { const x = p0[0] + (p1[0] - p0[0]) * k; sr.advance(Math.abs(x - sil.position.x) * 1.03); sil.position.x = x; sil.position.z = p0[1] + (p1[1] - p0[1]) * k + 0.3 * Math.sin(k * 3); }); sil.visible = false; sr.walk(false); sr.gait = 0; M.o1Lamp.mode = 'bad'; } },
      // 3. a closed door opens by itself (one of two, chosen per playthrough), while the player is not looking at it
      { id: 'ev_door', test: () => inCorr(P) && G.fired('d1') && dist2(P, selfDoor.pt) < 12 && lookAway(selfDoor.pt), loose: () => inCorr(P) && dist2(P, selfDoor.pt) < 24 && lookAway(selfDoor.pt), run: async () => {
        const d = selfDoor.door; if (d.isOpen) return; d.setOpen(0.8, { slow: true }); G.setFear(0.5); } },
      // 4. breathing from the empty dark room (distributor 2)
      { id: 'ev_breath', test: () => inCorr(P) && dist2(P, M.d2DoorPt) < 7.5 && !G.fired('d2'), loose: () => inCorr(P) && dist2(P, M.d2DoorPt) < 14, run: async () => {
        const n = v.breath === 2 ? 3 : 2; for (let i = 0; i < n; i++) { G.audio.play('breathLow', { pos: M.breathPt, vol: 0.9, ref: 1.2, rate: 1 + i * 0.05 }); await G.wait(2.4); }
        G.setFear(0.6); } },
      // 5. someone knocks on the pipes above the ceiling, moving along the corridor
      { id: 'ev_pipes', test: () => inCorr(P) && sceneT > 30 && (stillT > 2 || sceneT > 80), loose: () => inCorr(P), run: async () => {
        const ax = corrAxis(P), x0 = P.pos.x, z0 = P.pos.z, pat = v.pipes === 0 ? [0, 1, 2, 3] : v.pipes === 1 ? [3, 2, 1, 0] : [0, 0, 1, 1, 2];
        const at = (o) => (ax === 'x' ? V(x0 + o, P.pos.y + 2.65, z0) : V(x0, P.pos.y + 2.65, z0 + o));
        for (const k of pat) { G.audio.play('pipeKnock', { pos: at(v.pipes === 1 ? k * 2.5 - 2 : -k * 2.5 + 7), vol: 0.85, ref: 2 }); await G.wait(v.pipes === 2 ? 0.9 : 1.1); }
        await G.wait(0.6); G.audio.play('pipeKnock', { pos: V(P.pos.x, P.pos.y + 2.65, P.pos.z), vol: 1, ref: 1.2 }); } },
      // 6. a wheelchair starts to roll down the main corridor
      { id: 'ev_chair', test: () => inCorr(P) && G.fired('d1') && dist2(P, M.rollChair.getWorldPosition(new THREE.Vector3())) < 14 && lookAway(M.rollChair.getWorldPosition(new THREE.Vector3())), loose: () => inCorr(P) && lookAway(M.rollChair.getWorldPosition(new THREE.Vector3())), run: async () => {
        const c = M.rollChair, x0 = M.rollFrom, x1 = M.rollTo; G.audio.play('wheelchair', { pos: c, vol: 0.9, ref: 2 });
        await tween(G, 3.6, (k) => { c.position.x = x0 + (x1 - x0) * (1 - Math.pow(1 - k, 2)); c.rotation.y = Math.PI * 0.5 + 0.35 * Math.sin(k * 6); }); G.setFear(0.55); } },
      // 7. the player's own footsteps from the room he just left
      { id: 'ev_own', test: () => roomExit > 0 && G.fired('d1') && inCorr(P), loose: () => roomExit > 0 && inCorr(P), run: async () => {
        const c = roomExit === 1 ? M.d1Center : M.d2Center; for (let i = 0; i < 5; i++) { G.audio.step('concrete', { pos: V(c.x + (i % 2) * 0.4, c.y, c.z + i * 0.3), vol: 0.9, ref: 1.2 }); await G.wait(0.52); } G.setFear(0.6); } },
    ];
    S.watch((dt) => {
      if (G.ui.blocking || G.examining) return; sceneT += dt; stillT = speed() < 0.3 ? stillT + dt : 0;
      const room = inRoom(P, 'D1') ? 1 : inRoom(P, 'D2') ? 2 : 0;
      if (wasInRoom && !room && inCorr(P) && !G.fired('ev_own')) roomExit = wasInRoom; wasInRoom = room || null;
      // events are spaced out; once both distributors are on (or the player has been here two minutes) the remaining
      // events use looser triggers so a player who moves fast still meets most of them before the lab opens
      if (sceneT > 120) loose = true;
      if (running || sceneT - lastEv < (loose ? 6 : 9)) return;
      for (const e of evs) { if (G.fired(e.id)) continue; if (e.test() || (loose && e.loose && e.loose())) { G.fire(e.id); lastEv = sceneT; running++; G.bg(async () => { try { await e.run(); } finally { running--; } }); break; } }
    });
    // hints
    S.hint(() => G.has('fuse') || G.fired('fuseIn'), () => { const l = a.lamps.find((q) => a.inRect('WA', q.pos, 4)); if (l) { l.mode = 'bad'; l.stutter = 1.4; } G.audio.play('drawer', { pos: M.fusePos, vol: 0.5, ref: 1.5 }); }, 55, 40);
    S.hint(() => G.fired('d1'), () => { M.d1Lamp.mode = 'bad'; M.d1Lamp.stutter = 1.5; G.audio.play('lampBuzz', { pos: M.d1Lamp.pos, vol: 0.5, ref: 2 }); }, 70, 45);
    S.hint(() => G.fired('d2'), () => { G.audio.play('breathLow', { pos: M.breathPt, vol: 0.7, ref: 1.4 }); }, 80, 50);
    await G.until(() => G.fired('d1') && G.fired('d2') && inCorr(P));
    loose = true; { let tail = 0; await G.until(() => { tail += G.dt; return (evs.filter((e) => G.fired(e.id)).length >= 6 && !running) || tail > 30; }); }
    await G.wait(1.0);
    G.story.go(10);
  });

  // ======================= 10. first appearance of the Echo =======================
  S.register(10, async (G) => {
    const med = G.world.ensure('medical'), P = G.player, echo = G.echo; jumpIn(G, med); S.prep(10); S.equip(); G.ui.setHudVisible(true);
    for (const l of med.props.labLamps) l.setOn(true); // the lab door stays locked until the Echo has been seen (it opens below)
    // the cue: the background noise goes away completely
    // the player has to be in one of the long corridors (the main one, the north or south loop, the west connector)
    const LONG = ['M1', 'NW', 'SW', 'WC'];
    await G.until(() => med.inRect(LONG, P.pos));
    G.setFear(0.6); G.audio.setAmbience({}, 3.5); await G.wait(3.8);
    // put it at the far end of that corridor: about 11 m away: near enough to see what is wrong with it, on the side with more room
    const r = med.rectAt(P.pos) && LONG.includes(med.rectAt(P.pos).id) ? med.rectAt(P.pos) : med.rects.M1, ax = r.x1 - r.x0 >= r.z1 - r.z0 ? 'x' : 'z';
    const lo = (ax === 'x' ? r.x0 : r.z0) + 1.2, hi = (ax === 'x' ? r.x1 : r.z1) - 1.2, me = ax === 'x' ? P.pos.x : P.pos.z, dirW = hi - me > me - lo ? 1 : -1;
    const far = Math.max(lo, Math.min(hi, me + dirW * 11)), mid = ax === 'x' ? (r.z0 + r.z1) / 2 : (r.x0 + r.x1) / 2;
    const ex = ax === 'x' ? far : mid, ez = ax === 'x' ? mid : far, ey = med.origin.y;
    const thin = { ...MED_MOOD, fog: [0x0e1614, 0.02] }; for (const z of med.zones) z.mood = thin; G.world.setMood(thin);
    // wait until the player looks away from the far end, then put it there
    await G.until(() => !S.looking(V(ex, ey + 1.5, ez), { cos: 0.4, dist: 80, los: false }), 8).catch(() => {});
    echo.setForm('first'); echo.place(ex, ey, ez, 0); echo.faceTo(P.pos); echo.show(); echo.light.intensity = 11; echo.lookAt = true; echo.setPose('tilt');
    G.audio.play('droneHigh', { loop: false, vol: 0.2, pos: echo.group, ref: 6 });
    const seen = () => S.looking(V(ex, ey + 1.6, ez), { cos: 0.9, dist: 80, los: false });
    let waited = 0; await G.until(() => { waited += G.dt; if (waited > 9) { G.audio.play('lampBuzz', { vol: 0.4, pos: V(ex, ey + 2.5, ez), ref: 3 }); waited = 0; } return seen(); });
    S.watch(() => { P.focus = echo.group.visible && S.looking(V(ex, ey + 1.5, ez), { cos: 0.95, dist: 80, los: false }) ? 40 : null; });
    G.setFear(0.8); await G.wait(3.4);
    echo.wave(3.4); await G.wait(3.8); await G.wait(1.2);
    await G.say('ECHO_MAMA', { mouth: echo.rig, pos: echo.group, fx: 'none', ref: 4, reverb: 0.5 });
    await G.wait(0.5);
    // all lamps go out at once
    G.audio.play('lightsOut', { vol: 1, reverb: 0.3 }); for (const l of med.lamps) l.setOn(false); G.flashlight.flickerFor && G.flashlight.flickerFor(1.0); G.player.shake = 0.3; echo.hide(); echo.light.intensity = 0; P.focus = null;
    // a few fast footsteps pass the player
    const f = new THREE.Vector3(P.pos.x, P.pos.y, P.pos.z);
    for (let i = 0; i < 7; i++) { const k = i / 6; G.audio.step('tile', { pos: V(ex + (f.x - ex) * k + (i === 6 ? 0.5 : 0), ey + 0.1, ez + (f.z - ez) * k), vol: 0.95, ref: 1.2, rate: 1.3 }); await G.wait(0.17); }
    await G.wait(2.4);
    // emergency lighting returns; the figure is gone
    for (const z of med.zones) z.mood = EMERGENCY_MOOD; G.world.setMood(EMERGENCY_MOOD);
    for (const l of med.lamps) { l.color.set(0xff3828); l.base = 1.7; l.mode = 'slow'; l.setOn(true); }
    G.audio.play('powerUp', { vol: 0.5, reverb: 0.3 }); G.audio.setAmbience({ roomtone: 0.2, ventilation: 0.1, machine: { vol: 0.2, lp: 900 }, drone: 0.08 }, 3); G.setFear(0.55);
    S.hint(() => P.pos.x < -154, () => { G.audio.play('metalCreak', { pos: med.W(-153, 1.5, -39), vol: 0.5, ref: 3 }); }, 40, 30);
    med.props.labDoor.locked = false; G.audio.play('doorOpenLatch', { pos: med.props.labDoor.center, vol: 0.45, ref: 2, rate: 1.2 });
    // the archive at the bottom of the lab stairs is drawn from the moment the player heads that way (never a void down there)
    S.watch(() => { if (med.inRect(['LP', 'LS'], P.pos) || P.pos.x < -156) { const arc = G.world.areas.archive; if (!arc || !G.world.isActive(arc)) { try { G.world.addVisible('archive'); } catch (e) { console.error(e); } } } });
    await G.until(() => P.pos.x < -158);
    G.fire('arrivedArch'); G.story.go(11);
  });
}
