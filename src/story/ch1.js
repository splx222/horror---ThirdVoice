// Chapter I — Arrival: opening cards + phone call (0), car (1), grounds (2), guard post (3), elevator (4).
import * as THREE from 'three';
import { V } from './story.js';
import { placeItem } from '../world/areas/ground.js';
import { drawCarFeed, drawStatic, drawBlank, runFeed, crtOn, filmsReady, FILM_RES } from '../world/feeds.js';
import { tween } from '../interaction/devices.js';
import { CANCEL as CANCEL_ } from '../game.js';

const BACKSTORY = [
  { t: ['ТРЕТИЙ ГОЛОС'], cls: 'big', sec: 3.2 },
  { t: ['THE THIRD VOICE'], cls: 'mid', sec: 2.4 },
  { t: ['Некоторым голосам лучше не отвечать.'], sec: 3.6 },
  { t: ['В 1986 году на секретной подземной исследовательской станции под кодовым названием Station 09 проводились эксперименты по изучению человеческого сознания посредством акустических частот.'], sec: 6.5 },
  { t: ['Учёные обнаружили, что определённые звуковые колебания способны сохранять фрагменты человеческой памяти, эмоциональные реакции и даже отдельные элементы личности.'], sec: 6.5 },
  { t: ['Изначально это открытие считалось величайшим научным прорывом в истории человечества.'], sec: 4.2 },
  { t: ['Однако спустя несколько месяцев исследователи начали замечать странности.'], sec: 4 },
  { t: ['Аппаратура воспроизводила разговоры, которые никогда не записывались.', 'Из отключённых динамиков доносились голоса.', 'Некоторые сотрудники слышали собственные голоса из соседних помещений.'], sec: 7 },
  { t: ['Вскоре исследователи поняли, что обнаруженный феномен не просто сохраняет информацию.'], sec: 4.6 },
  { t: ['Он учится.'], sec: 2.4 }, { t: ['Он наблюдает.'], sec: 2.4 }, { t: ['Он пытается понять, что значит быть человеком.'], sec: 3.6 },
  { t: ['Феномен получил название «Эхо».'], sec: 3.4 },
  { t: ['19 ноября 1986 года связь со станцией была окончательно потеряна.', 'Сорок семь сотрудников исчезли.'], sec: 5.4 },
  { t: ['Правительство засекретило произошедшее, а станцию навсегда закрыли.', 'Среди пропавших числилась доктор Элизабет Уорд — мать главного героя.'], sec: 6.4 },
  { t: ['Прошло двенадцать лет.'], sec: 3.4 },
  { t: ['В ночь на 19 ноября 1998 года двадцатилетний Даниэль Уорд просыпается от телефонного звонка.', 'Подняв трубку, он слышит слабое дыхание.', 'Затем раздаётся голос, который он не слышал с детства.'], sec: 8 },
];

// the narrator reads the backstory cards (NAR_01 = the tagline … NAR_15 = the night of the call), when those recordings exist
BACKSTORY.forEach((c, i) => { if (i >= 2) c.nar = 'NAR_' + String(i - 1).padStart(2, '0'); });

export function register(S) {
  // ======================= 0. opening =======================
  S.register(0, async (G) => {
    G.ui.fadeInstant(1); G.ui.setHudVisible(false);
    G.world.show(); // the station is built and its shaders compiled in the background (World.prewarm) while the screen is black: nothing is drawn yet
    G.world.setMood({ fog: [0x000000, 0.1], ambient: [0x000000, 0], hemi: [0x000000, 0x000000, 0] }, true);
    const tone = G.audio.play('roomtone', { loop: true, vol: 0.18, bus: 'music', fadeIn: 3 });
    if (!G.state.seenHowto) { await G.ui.howTo(); G.state.seenHowto = true; G.save && G.save(); } // how the controls and items work, before the story
    const skipped = await G.ui.cards(BACKSTORY);
    await G.wait(0.8);
    // phone rings on black, is picked up, faint breathing, Elizabeth
    { let rh = null; for (let i = 0; i < 2; i++) { rh = G.audio.play('phoneRing', { vol: 0.5, reverb: 0.3 }); await G.wait(3.3); } if (rh) rh.stop(0.12); } // two rings (each recording is one ring), cut by the pickup
    G.audio.play('phonePickup', { vol: 0.6 }); await G.wait(1.0);
    G.audio.play('breathLow', { vol: 0.5, reverb: 0.2 }); await G.wait(2.2);
    await G.say('PRO_01', { fx: 'phone', after: 1.3 }); await G.say('PRO_02', { fx: 'phone', after: 1.2 }); await G.say('PRO_03', { fx: 'phone', after: 3.2 });
    await G.say('PRO_04', { fx: 'phone', after: 0.8 });
    G.audio.play('phoneDead', { vol: 0.5 }); await G.wait(1.6);
    if (tone) tone.stop(1.2);
    await G.wait(1.2);
    // still on black: let the background build/compile of the station finish first, so the car never stutters (skipped cards)
    { let t = 0; await G.until(() => G.prewarmed || (t += G.dt) > 25); }
    G.story.go(1);
  });

  // ======================= 1. the car =======================
  S.register(1, async (G) => {
    const a = G.world.ensure('ground'); G.world.show('ground'); S.startWeather(); S.prep(1);
    G.ui.setHudVisible(true); G.hands.setVisible(true);
    const car = a.props.car; car.setLights(true); car.wipersOn = true; car.rainOn = true; car.group.visible = true; car.setDome(0.9);
    const eye = new THREE.Vector3(-0.4, 1.16, 0.22);
    G.player.teleport(-0.4, 0, 0.2, 0); G.player.setSeat({ pos: eye, yaw: 0, yawRange: 2.4, pitchRange: 0.85, car: true }); G.player.seatInteract = true; G.player.fovBase = 74;
    G.hands.setVisible(true); G.hands.pose('R', 'wheel'); G.hands.pose('L', 'low'); G.hands.setAnchor('R', () => car.wheelPoint('R')); G.hands.setAnchor('L', () => car.wheelPoint('L')); G.state.items = {}; // start the car scene empty-handed
    G.world.zoneLock = a.zones.find((z) => z.name === 'car'); G.world.applyZone(G.world.zoneLock);
    G.audio.setReverb('car', 0.3);
    const engine = G.audio.play('engineIdle', { loop: true, vol: 0.35, pos: V(0, 0.5, -1.5), ref: 1.2, reverb: 0.15 });
    const wip = G.audio.play('wipers', { loop: true, vol: 0.35, pos: V(0, 1.0, -0.9), ref: 1 });
    const radio = G.audio.play('radioMusic', { loop: true, vol: 0.22, bus: 'music', pos: V(0, 0.9, -0.35), ref: 0.5, lp: 3200 });
    // items on the passenger seat: made (and their materials compiled, textures uploaded) while the screen is still black
    const mk = (key, x, z, ry, y = 0.585) => G.itemsSys.pickup(a, key, placeItem(G, a, key, x, y, z, ry), { examine: true }); // the cushion's top is flat at 0.585
    const items = [mk('flashlight', 0.33, 0.16, 0.5), mk('recorder', 0.47, 0.4, -0.25), mk('pass', 0.51, 0.17, 0.2), mk('photo', 0.3, 0.42, -0.4)];
    try { await Promise.race([G.world.compileFor(a.group), G.wait(2)]); G.world.upload(car.group); } catch (e) { if (e === CANCEL_) throw e; }
    await G.ui.fade(0, 3.2); // from black into the car, rain loud
    G.setFear(0.12);
    // Daniel talks to himself: one line at a time, queued so they never overlap
    let q = Promise.resolve(); const tk = G.token;
    const sayQ = (id) => { q = q.then(() => (G.token === tk ? G.say(id, { who: 'Даниэль' }) : null)).catch(() => {}); return q; };
    G.wait(1.4).then(() => sayQ('DCAR_01')).catch(() => {});
    const taken = () => ['flashlight', 'recorder', 'pass', 'photo'].filter((k) => G.has(k)).length;
    S.hint(() => taken() > 0, () => { S.lightning(true); sayQ('DCAR_02'); }, 22, 34);
    const LINE = { flashlight: 'DCAR_FL', recorder: 'DCAR_REC', pass: 'DCAR_PASS', photo: 'DCAR_PHOTO' }, said = {};
    // after the first pickup, give a shorter window for the rest
    let since = 0; await G.until(() => { for (const k in LINE) if (!said[k] && G.has(k)) { said[k] = true; sayQ(LINE[k]); } if (taken() === 4) return true; if (taken() > 0) { since += G.dt; if (since > 75 && taken() >= 1) return true; } return false; });
    for (const it of items) if (it.enabled) { it.enabled = false; it.obj.visible = false; }
    S.equip();
    G.hands.pose('R', 'wheel'); await q; await G.wait(0.8);
    await G.say('DCAR_OFF', { who: 'Даниэль' }); await G.wait(0.4);
    // engine off
    G.audio.play('engineOff', { vol: 0.7, pos: V(0, 0.5, -1.5) }); if (engine) engine.stop(0.2); if (radio) radio.stop(0.12); car.wipersOn = false; if (wip) wip.stop(0.6);
    G.hands.touch('R', () => car.group.localToWorld(V(-0.33, 0.86, -0.3)), 0.35, { aim: [0.25, 0.3, -1.3] }); // turns the key
    await G.wait(0.8); G.audio.play('thunderFar', { vol: 0.5 }); await G.wait(3.0);
    // getting out is the player's move: look left, E on the door handle; then one continuous movement (no fade, no cut)
    let go = false; const hdl = new THREE.Object3D(); hdl.position.set(0.06, 0.9, 0.72); car.door.group.add(hdl);
    const exitIt = a.interact({ obj: hdl, radius: 0.7, hitbox: [0.14, 0.32, 0.5, 0, 0.02, 0], label: 'Выйти из машины', reachSide: 'L', onUse: () => { go = true; exitIt.enabled = false; } });
    exitIt.hold = 1.1; exitIt.holdMin = 1.0; G.world.refresh();
    G.say('DCAR_GO', { who: 'Даниэль' }).catch(() => {});
    S.hint(() => go, () => G.sub('Посмотрите налево: E — открыть дверь и выйти.', null, 4.5), 14, 25);
    await G.until(() => go);
    await exitCar(G, a, car);
    G.story.go(2);
  });

  // ======================= 2. approach =======================
  S.register(2, async (G) => {
    const a = G.world.ensure('ground'); G.world.show('ground'); S.startWeather(); S.prep(2); S.equip();
    G.ui.setHudVisible(true); G.world.zoneLock = null; G.player.setSeat(null); G.player.moveLocked = G.player.lookLocked = false; G.hands.setVisible(true);
    if (S.unplaced || (!G.state.fired.gateIntro && !G._fromCar)) G.player.teleport(-1.75, 0, 0.42, 0); G._fromCar = false; // straight from the car: already standing there
    G.setFear(0.2); const gate = a.props.gateObj; a.props.car.setLights(true);
    a.gate.it.enabled = true; a.gate.it.label = 'Открыть ворота';
    await G.until(() => a.gate.open);
    G.fire('gateIntro');
    // metallic creak far to the left: nothing there when approached
    const spot = a.W(-10, 1.4, -20);
    await G.until(() => G.player.pos.z < -11);
    const creak = G.audio.play('metalCreak', { loop: true, vol: 0.5, pos: spot, ref: 3, rate: 0.9 });
    let came = false;
    const stopW = S.watch(() => { const d = G.player.pos.distanceTo(spot); if (d < 5.5 && !came) { came = true; if (creak) creak.stop(0.25); G.fire('creakQuiet'); } });
    // someone's footsteps: after the player stops once, a few more soft steps behind
    await G.until(() => G.player.pos.z < -19);
    await G.until(() => G.player.idle > 1.0 && G.player.pos.z < -19);
    if (!G.fired('followSteps')) {
      G.fire('followSteps');
      for (let i = 0; i < 4; i++) { const p = G.relFixed(172, 3.4 - i * 0.25); G.audio.play(`step_mud_${i % 4}`, { pos: p, vol: 0.55, rand: 0.1, reverb: 0.2 }); await G.wait(0.62 - i * 0.04); }
      G.setFear(0.4); G.model.lookedBehind += 0; G.flashlight.flickerFor(0.7);
    }
    await G.until(() => G.player.pos.z < -32.8 && G.player.pos.x > -13);
    G.story.go(3);
  });

  // ======================= 3. guard post =======================
  S.register(3, async (G) => {
    const a = G.world.ensure('ground'); G.world.show('ground'); S.startWeather(); S.prep(3); a.gate.set(true);
    if (S.unplaced) { G.player.setSeat(null); G.player.teleport(0, 0, -35.5, 0); G.world.zoneLock = null; G.world.refresh(); }
    G.ui.setHudVisible(true); G.hands.setVisible(true);
    S.hint(() => G.flashlight.on || G.state.power.guard, () => G.sub('F — включить фонарик', null, 3.5), 5, 60);
    const mons = a.props.monitors, lamps = a.props.lobbyLamps, breaker = a.props.breaker;
    const carPt = new THREE.Vector3(0, 1.1, -2.7), monP = a.W(-7.0, 1.0, -32.85);
    let figure = true, figSeen = false, figGone = false; filmsReady('cam');
    const power = async () => {
      G.state.power.guard = true; G.save(); G.audio.play('powerUp', { vol: 0.8, pos: a.W(0, 2, -40), ref: 6 });
      G.player.shake = 0.25; await G.wait(0.5);
      lamps.forEach((l, i) => setTimeout(() => { l.setOn(true); G.audio.play('lampBuzz', { vol: 0.35, pos: l.pos, ref: 2 }); }, i * 280 + Math.random() * 120));
      G.audio.play('hum', { loop: true, vol: 0.28, pos: a.W(-7, 1.5, -34), ref: 3 }); G.audio.play('crtWhine', { loop: true, vol: 0.14, pos: a.W(-7, 1, -33), ref: 1.2 });
      runFeed(G, mons[0], (c) => drawStatic(c, 128, 96, 0.9)); runFeed(G, mons[2], (c) => drawStatic(c, 128, 96, 0.9));
      runFeed(G, mons[1], (c, t) => drawCarFeed(c, t, figure), 14, FILM_RES);
      a.props.callLever.it.label = 'Вызвать лифт';
      G.sub('Питание поста охраны восстановлено.', null, 3);
    };
    G.onGuardPower = power;
    if (G.state.power.guard) { /* debug jump: already powered */ lamps.forEach((l) => l.setOn(true)); runFeed(G, mons[0], (c) => drawStatic(c)); runFeed(G, mons[1], (c, t) => drawCarFeed(c, t, figure), 14, FILM_RES); runFeed(G, mons[2], (c) => drawStatic(c)); }
    else {
      lamps.forEach((l) => l.setOn(false)); a.fixtureOff && a.fixtureOff();
      S.hint(() => G.state.power.guard, () => { // diegetic: the lamp in the breaker room flickers
        const l = a.lamps.find((q) => q.pos.z < -48 && !q.on); if (l) { l.setOn(true); G.audio.play('lampBuzz', { vol: 0.5, pos: l.pos, ref: 3 }); setTimeout(() => l.setOn(false), 900); }
      }, 55, 38);
    }
    // he leans in to the picture of his own car
    S.watch(() => { G.player.focus = G.state.power.guard && S.looking(monP, { cos: 0.955, dist: 2.6, los: false }) ? 32 : null; });
    // gaze trick
    let tm = 0, tc = 0;
    S.watch((dt) => {
      if (!G.state.power.guard || figGone) return;
      const seesMon = S.looking(monP, { cos: 0.86, dist: 4.5, los: false });
      if (!figSeen) { tm = seesMon ? tm + dt : Math.max(0, tm - dt); if (tm > 1.4) { figSeen = true; G.setFear(0.55); G.audio.play('stingerSoft', { vol: 0.4 }); } return; }
      if (figure) {
        const seesCar = G.player.pos.z > -37 && S.looking(carPt, { cos: 0.92, dist: 60 });
        tc = seesCar ? tc + dt : Math.max(0, tc - dt * 0.5);
        if (tc > 1.6) { figure = false; G.setFear(0.4); } // the feed changes while the player looks at the real (empty) car
      } else if (seesMon) { figGone = true; G.sub('...', null, 1.5); G.audio.play('static', { vol: 0.25, pos: monP, ref: 1 }); G.setFear(0.3); }
    });
    // cabin: calling and descending
    const cabin = a.props.cabin, cc = a.W(13.6, 0, -39);
    G.elevatorReady = false;
    G.onElevatorCall = async () => {
      G.audio.play('eleStart', { vol: 0.8, pos: a.W(14, 1.5, -39), ref: 4 }); { const m = G.audio.play('elevatorMotor', { vol: 0.35, pos: a.W(14, 3, -39), ref: 3, loop: true }); if (m) m.stop(2.5); }
      await G.wait(2.4); cabin.lamp.setOn(true); G.audio.play('eleDing', { vol: 0.7, pos: a.W(12, 2.6, -39) });
      await cabin.doors(true, 3.0); G.elevatorReady = true; cabin.downLever.it.enabled = true; G.fire('elevatorOpen');
    };
    if (G.state.power.guard) { a.props.callLever.it.enabled = true; }
    // wait for the descent to be started
    await new Promise((res) => { G.onElevatorDown = () => res(); });
    G.story.go(4);
  });

  // ======================= 4. the elevator =======================
  // One continuous ride: the doors close, the cabin starts, the lullaby comes from the speaker, the cabin slows and stops,
  // the doors open on the admin wing. The two cabins (surface / admin wing) are built identically and stand on the same x/z,
  // 30 m apart; the admin wing is made visible behind the closed doors before arrival, and at the stop only the player's
  // height changes (lights, sounds and view carry over), so there is no fade, no dip in the light and no build or compile.
  S.register(4, async (G) => {
    const a = G.world.ensure('ground'); G.world.show('ground'); S.prep(4); a.gate.set(true); S.equip(); G.ui.setHudVisible(true);
    const cabin = a.props.cabin; const P = G.player;
    if (S.unplaced || !G.fired('elevatorOpen')) { cabin.lamp.setOn(true); cabin.setDoors(1); P.teleport(13.6, 0, -39, Math.PI / 2); G.world.zoneLock = null; }
    G.lockMove(false);
    const ad = G.world.ensure('admin'); const acab = ad.props.cabin; // already built and compiled in the background (prewarm)
    await cabin.doors(false, 2.2);
    G.world.addVisible('admin'); acab.setDoors(0); acab.lamp.setOn(true); acab.lamp.mode = cabin.lamp.mode;
    const dy = ad.origin.y - a.origin.y;
    G.audio.play('eleStart', { vol: 0.9, pos: cabin.speakerPos, ref: 4 }); P.shake = 0.5;
    const mP = a.W(13.6, 3.0, -39), cP = a.W(13.6, 2.5, -38.5), lP = cabin.speakerPos.clone();
    const motor = G.audio.play('elevatorMotor', { loop: true, vol: 0.55, pos: mP, ref: 2.5, fadeIn: 1.0 });
    const cable = G.audio.play('cableScrape', { loop: true, vol: 0.28, pos: cP, ref: 2 });
    G.setFear(0.3);
    let vib = 0.18; const tk = G.token; const shake = G.addTicker(() => { if (tk !== G.token) { shake(); return; } P.shake = Math.max(P.shake, vib); }); // vibration
    G.world.setMood({ fog: [0x0a0e0c, 0.03], ambient: [0x2a3028, 0.85], hemi: [0x2c3830, 0x12140e, 0.5] });
    await G.wait(1.2);
    const lull = G.audio.play('lullaby', { vol: 0.55, pos: lP, ref: 0.8, reverb: 0.4, bus: 'voice', lp: 5200, fadeIn: 1.2 });
    await G.wait(2.8); G.audio.play('metalCreak', { vol: 0.5, pos: a.W(14.5, 2.5, -41), ref: 2 });
    await G.wait(4.0);
    // slowing down
    if (motor) motor.setRate(0.82, 0.8); vib = 0.1; await G.wait(1.6);
    // arrival: the same spot in the identical cabin below; keep the view as it is (no teleport reset)
    P.pos.y += dy; G.world._snap = true; G.world.zoneLock = null;
    for (const [h, v] of [[motor, mP], [cable, cP], [lull, lP]]) if (h) h.setPos(v.clone().setY(v.y + dy));
    G.world.hide('ground'); shake(); acab.lamp.mode = 'slow';
    motor && motor.stop(0.9); cable && cable.stop(0.6);
    G.audio.play('eleStop', { vol: 0.9, pos: ad.W(acab.cx, 1, acab.cz), ref: 3 }); P.shake = 0.55; await G.wait(0.9);
    G.audio.play('eleDing', { vol: 0.6, pos: ad.W(acab.cx - 1.5, 2.6, acab.cz) }); await G.wait(0.5);
    await acab.doors(true, 2.6); G.setFear(0.35);
    await G.wait(2.4); if (lull) lull.stop(0.04); G.audio.play('click', { vol: 0.3, pos: acab.speakerPos }); // abrupt cut
    G.fire('arrivedAdmin'); await G.wait(0.6);
    G.story.go(5);
  });
}

// Getting out of the car in one movement: the left hand pulls the handle, the door swings open, Daniel turns to the opening,
// ducks out under the roof, stands up in the rain, turns round and pushes the door shut, then faces the gate.
async function exitCar(G, a, car) {
  const P = G.player, H = G.hands, door = car.door, seat = P.seat;
  P.lookLocked = true; seat.yawRange = 10; seat.pitchRange = 1.5;
  await G.wait(0.3); G.audio.play('doorOpenLatch', { vol: 0.6, pos: V(-0.85, 0.9, 0.15), ref: 1 });
  G.audio.play('carDoor', { vol: 0.55, pos: V(-0.95, 0.9, 0.2), rate: 1.15 });
  G.world.zoneLock = null; G.audio.setReverb('outdoor', 0.35); car.setDome(0.3);
  await tween(G, 0.85, (k) => door.open(k * k * (3 - 2 * k)));
  // the path of the eyes (car-local = world: the car sits at the origin), with the view direction at each point
  const y0 = P.yaw, p0 = P.pitch;
  const K = [ // t, x, y, z, yaw, pitch
    [0.0, seat.pos.x, seat.pos.y, seat.pos.z, y0, p0],
    [0.7, -0.62, 1.09, 0.25, 1.3, -0.12],
    [1.5, -1.05, 1.01, 0.31, 1.45, -0.28],
    [2.3, -1.5, 1.44, 0.38, 1.05, -0.05],
    [3.1, -1.78, 1.66, 0.43, -0.95, -0.12],
    [3.4, -1.78, 1.66, 0.43, -1.05, -0.15],
    [4.3, -1.75, 1.66, 0.42, 0, 0],
  ];
  const curve = new THREE.CatmullRomCurve3(K.map((k) => V(k[1], k[2], k[3])), false, 'centripetal');
  const T = K[K.length - 1][0]; let t = 0, closed = false, stepN = 0; const sm = (x) => x * x * (3 - 2 * x);
  H.forceWalk = true; H.setAnchor('B', null); // from here the hands go down out of view; the body is not drawn outside the car
  await new Promise((res) => {
    const tk = G.token; const off = G.addTicker((dt) => {
      if (tk !== G.token) { off(); res(); return; }
      t = Math.min(T, t + dt); let i = 0; while (i < K.length - 2 && t > K[i + 1][0]) i++;
      const e = sm((t - K[i][0]) / (K[i + 1][0] - K[i][0]));
      seat.pos.copy(curve.getPoint((i + e) / (K.length - 1)));
      const dy = Math.atan2(Math.sin(K[i + 1][4] - K[i][4]), Math.cos(K[i + 1][4] - K[i][4]));
      P.yaw = K[i][4] + dy * e; P.pitch = K[i][5] + (K[i + 1][5] - K[i][5]) * e; seat.yaw = P.yaw;
      if (t > 1.6 && stepN === 0) { stepN++; G.audio.play('step_mud_0', { vol: 0.5, pos: V(-1.3, 0.05, 0.4), rand: 0.1 }); }
      if (t > 2.15 && stepN === 1) { stepN++; G.audio.play('step_mud_1', { vol: 0.5, pos: V(-1.6, 0.05, 0.45), rand: 0.1 }); }
      if (t > 2.75 && !closed) { closed = true; H.touch('R', () => door.group.localToWorld(V(0.02, 1.12, 0.86)), 0.25, { aim: [1.15, 0.2, -0.25] }); tween(G, 0.32, (k) => door.open(1 - k * k)).then(() => { G.audio.play('carDoor', { vol: 0.95, pos: V(-0.95, 0.9, 0.2), rate: 0.92 }); car.setDome(0); G.player.shake = 0.15; }).catch(() => {}); }
      if (t >= T) { off(); res(); }
    });
  });
  door.open(0); H.forceWalk = false;
  P.setSeat(null); P.seatInteract = false; P.fovBase = 72; P.lookLocked = false;
  P.teleport(-1.75, 0, 0.42, 0); P.eye = P.eyeStand; H.pose('L', 'rest'); H.pose('R', 'carry'); if (!G.flashlight.has) G.flashlight.give();
  G.fire('exitedCar'); G._fromCar = true;
}
