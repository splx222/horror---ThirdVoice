// Endings: A — Тишина (30), B — Побег (31), C — Снова (32).
import * as THREE from 'three';
import { V } from './story.js';
import * as P3 from '../world/props.js';
import { makeElizabeth } from '../world/elizabeth.js';
import { tween } from '../interaction/devices.js';
import { drawText, runFeed, drawBlank } from '../world/feeds.js';
import { DAWN, CARM } from '../world/areas/ground.js';
import { CHILD_MOOD } from '../world/areas/archive.js';
import { HALL_MOOD } from '../world/areas/hall.js';

const MORNING = { fog: [0xe0d0b0, 0.012], ambient: [0xf0dcb0, 1.9], hemi: [0xfff0d0, 0x9a8060, 1.2], bg: 0xe0d0b0 };

function wrapUp(G, text) {
  G.state.ended = true; G.save(); G.ui.endScreen(text);
  setTimeout(() => {
    const e = document.getElementById('end'); if (!e || document.getElementById('endhint')) return; const d = document.createElement('div'); d.id = 'endhint'; d.textContent = 'Enter — в главное меню'; d.style.cssText = 'position:absolute;bottom:6%;left:0;right:0;text-align:center;font:14px Courier New,monospace;color:#777;opacity:0;transition:opacity 3s'; e.appendChild(d); requestAnimationFrame(() => { d.style.opacity = 1; });
    window.addEventListener('keydown', (ev) => { if (ev.code === 'Enter') { G.state.scene = 0; G.save(); G.allowUnload = true; location.reload(); } });
  }, 9000);
}
function cleanup(G) {
  const ch = G.chase; if (ch) ch.halt(); G.echo.hide(); G.echo.light.intensity = 0; G.held = null; G.hiding = null; G.player.hidden = null; G.setFear(0); const r = G.renderer.params; r.flash = 0; r.tear = 0; r.vhs = 0; r.pulse = 0;
}
const setZ = (a, m) => { for (const z of a.zones) z.mood = m; };

export function register(S) {
  // ======================= ENDING A — Silence =======================
  S.register(30, async (G) => {
    const h = G.world.ensure('hall'), P = G.player; cleanup(G); G.lockControls(true); G.state.ending = 'A'; G.save();
    const ctrl = h.W(-281, 1.5, -96), echoPos = h.W(-281, 1.6, -94); G.audio.setAmbience({ hum: 0.3, machine: 0.3 }, 0.5);
    G.audio.play('powerDown', { pos: ctrl, vol: 1, ref: 4 });
    // devices shut down one by one
    const lamps = [...h.lamps].filter((l) => l !== h.props.podLamp); for (let i = 0; i < lamps.length; i++) { const l = lamps[i]; G.audio.play('lightsOut', { pos: l.pos || ctrl, vol: 0.35, ref: 4 }); l.setOn(false); if (i % 3 === 0) await G.wait(0.35); }
    for (const m of h.props.monitors) runFeed(G, m, (c) => drawBlank(c), 2);
    G.audio.setAmbience({ hum: 0.18, machine: 0.12 }, 2.2); await G.wait(2.0);
    // the Echo screams with the voices of dozens of people
    G.audio.play('screamMany', { pos: echoPos, vol: 1, ref: 5, reverb: 0.5 }); P.shake = 0.7;
    G.echo.setForm('final'); G.echo.place(echoPos.x, h.origin.y, echoPos.z, 0); G.echo.faceTo(P.pos); G.echo.show();
    await G.wait(3.6); G.audio.setAmbience({}, 3); await G.wait(1.8); G.echo.hide();
    // only Elizabeth remains — the real one, warm
    const sp = V(P.pos.x, P.pos.y + 1.6, P.pos.z - 0.3); const ns = G.state.nameSpoken;
    if (ns >= 1) G.say('ENDA_01', { pos: P.camera, fx: 'echo-whisper', vol: 0.3 + 0.12 * ns, wait: false, rate: 0.93, sub: false, ref: 1 }).catch(() => {});
    await G.say('ENDA_01', { pos: P.camera, fx: ns === 0 ? 'none' : 'warm', ref: 1, reverb: ns === 0 ? 0.25 : 0.4, who: 'Элизабет', after: 1.2 });
    await G.say('ENDA_02', { pos: P.camera, fx: ns === 0 ? 'none' : 'warm', ref: 1, reverb: 0.35, who: 'Элизабет', after: 1.0 });
    await G.ui.fade(1, 3.5); G.audio.setAmbience({}, 1);
    // the child's room, morning
    const c = G.world.ensure('child'); G.world.show('child'); G.world.refresh && G.world.refresh(); setZ(c, MORNING); G.world.setMood(MORNING, true); c.props.sunLamp.base = c.props.sunLamp.base0 * 1.5; const E = c.props.endA, oy = c.origin.y; c.props.sunLamp.color.set(0xfff0c8);
    P.hidden = null; P.teleport(E.bed[0], oy + 0.2, E.bed[1], E.yaw); P.setSeat({ pos: V(E.bed[0], oy + 1.0, E.bed[1]), yaw: E.yaw, yawRange: 0.9, pitchRange: 0.5 }); G.hands.setVisible(true); G.hands.pose('R', 'rest'); G.hands.pose('L', 'rest');
    const mo = makeElizabeth(); P3.poseFigure(mo, 'sit'); P3.setFace(mo, 'woman_smile'); mo.position.set(E.mom[0], -0.38, E.mom[1]); mo.rotation.y = E.mom[2]; mo.scale.setScalar(1.0); G.scene.add(mo); mo.position.y += c.origin.y; mo.position.x += 0; mo.position.z += 0;
    const chr = P3.chair({}); chr.position.set(E.chair[0], oy, E.chair[1]); chr.rotation.y = E.chair[2]; G.scene.add(chr);
    G.audio.setAmbience({ birds: 0.25, clockTick: 0.06, roomtone: 0.08 }, 3); G.audio.setReverb('child', 0.4);
    const piano = G.audio.play('lullaby', { vol: 0.12, bus: 'music', rate: 0.9, reverb: 0.5 });
    await G.ui.fade(0, 4.0); G.setFear(0); await G.wait(2.4);
    const mp = V(E.mouth[0], oy + E.mouth[1], E.mouth[2]);
    await G.say('ENDA_03', { pos: mp, fx: 'none', ref: 1.2, reverb: 0.3, who: 'Элизабет', after: 0.9, vol: 0.9 });
    // she takes his hand
    P3.poseFigure(mo, 'sit'); const pp = mo.userData.parts; await tween(G, 1.4, (k) => { pp.armR.sh.rotation.x = -1.1 * k; pp.armR.sh.rotation.z = -0.5 * k; });
    G.hands.touch('R', () => pp.armR.el.localToWorld(V(0, -0.36, 0)), 1.6, { aim: [0.25, 0.2, -1.4] }); G.audio.play('click', { vol: 0.15, pos: mp, ref: 1 }); await G.wait(1.8);
    await G.say('ENDA_04', { pos: mp, fx: 'whisper', ref: 1, reverb: 0.3, who: 'Элизабет', after: 1.5, vol: 0.85 });
    await G.ui.fade(1, 5.5); if (piano) piano.stop(4); G.audio.setAmbience({ birds: 0.3 }, 1); await G.wait(5.0); G.audio.setAmbience({}, 3.5); await G.wait(4.6); G.audio.setAmbience({}, 0.1);
    await G.wait(4.2); wrapUp(G, 'КОНЕЦ');
  });

  // ======================= ENDING B — Escape =======================
  S.register(31, async (G) => {
    const h = G.world.ensure('hall'), P = G.player; cleanup(G); G.state.ending = 'B'; G.save();
    // the exit door unlocks; he walks out
    const ed = h.props.exitDoor; ed.locked = false; ed.setOpen(1); G.audio.play('doorOpenLatch', { pos: ed.center, vol: 0.8, ref: 3 }); G.audio.play('powerUp', { pos: ed.center, vol: 0.4, ref: 3 });
    G.audio.setAmbience({ hum: 0.15, machine: 0.1, wind: 0.08 }, 2); G.sub('Аварийный выход открыт.', null, 3.5);
    G.lockControls(false); const ex = V(-261.0, 0, -96);
    S.hint(() => false, () => { G.audio.play('sparkle', { pos: ed.center, vol: 0.3, ref: 3 }); }, 20, 20);
    await G.until(() => P.pos.x > -261.4 && P.pos.z > -98 && P.pos.z < -94);
    G.lockControls(true); await G.ui.fade(1, 1.6); G.audio.setAmbience({}, 0.3);
    // a staircase climbing out, in the dark
    for (let i = 0; i < 12; i++) { G.audio.step('metal', { vol: 0.5 }); await G.wait(0.5 - i * 0.012); } G.audio.play('doorOpenLatch', { vol: 0.7, rate: 0.9 }); await G.wait(1.0);
    // dawn in the forest
    const a = G.world.ensure('ground'); G.world.show('ground'); G.world.refresh && G.world.refresh(); S.startWeather();
    for (const z of a.zones) { z.mood = z.name === 'car' ? { ...DAWN, ambient: [0x9a9ca8, 1.5] } : DAWN; if (z.name === 'outdoors' || z.name === 'doorway') { z.rain = 0; z.amb = { birds: { vol: 0.45 }, wind: { vol: 0.18 }, forest: { vol: 0.25 } }; } if (z.name === 'car') { z.rain = 0; z.amb = { wind: { vol: 0.1, lp: 800 }, birds: { vol: 0.12, lp: 1800 } }; } }
    G.world.rainTarget = 0; const car = a.props.car; car.setLights(false); car.wipersOn = false; car.dropsOff(); car.setClock && car.setClock('06:12');
    G.world.setMood(DAWN, true); const sp = a.spawns.dawn; P.teleport(sp.x, sp.y, sp.z, 2.77); G.world.zoneLock = null; G.world.zone = null; G.hands.pose('R', 'rest');
    G.audio.setAmbience({ birds: 0.45, wind: 0.18, forest: 0.25 }, 0.1);
    await G.ui.fade(0, 3.5); G.lockControls(false); G.setFear(0.1);
    // walk to the car
    let entered = false; const it = a.interact({ obj: car.group, radius: 3.2, hitbox: [2.4, 1.6, 4.4, 0, 0.8, 0.4], reach: false, label: () => 'Сесть в машину', can: () => !entered, onUse: () => { entered = true; } });
    S.hint(() => entered, () => { G.audio.play('chime', { pos: V(0, 1, 0), vol: 0.25, ref: 2 }); G.sub('Машина стоит у ворот.', null, 3); }, 35, 40);
    await G.until(() => entered); it.enabled = false; G.lockControls(true); await G.ui.fade(1, 0.5);
    G.audio.play('carDoor', { pos: V(-1.0, 0.8, 0.3), vol: 0.8 }); P.teleport(-0.4, 0, 0.2, 0); P.setSeat({ pos: car.seatEye.clone(), yaw: 0, yawRange: 2.6, pitchRange: 0.85 }); P.seatInteract = false; P.fovBase = 74;
    G.world.zoneLock = a.zones.find((z) => z.name === 'car'); G.world.applyZone(G.world.zoneLock); G.audio.setReverb('car', 0.3); G.hands.pose('R', 'wheel'); G.hands.pose('L', 'low'); G.hands.setAnchor('R', () => car.wheelPoint('R')); G.hands.setAnchor('L', () => car.wheelPoint('L')); car.group.visible = true;
    await G.wait(0.4); G.audio.play('carDoor', { pos: V(-1.0, 0.8, 0.3), vol: 0.9, rate: 0.9 }); await G.ui.fade(0, 1.4); G.lockControls(false); P.moveLocked = true; await G.wait(1.2);
    // start the engine, radio host
    G.audio.play('engineStart', { vol: 0.8, pos: V(0, 0.5, -1.5) }); await G.wait(1.6); const engine = G.audio.play('engineIdle', { loop: true, vol: 0.3, pos: V(0, 0.5, -1.5), ref: 1.2, reverb: 0.15, fadeIn: 1.8 }); await G.wait(1.4);
    const rpos = V(0, 0.9, -0.35); const music = G.audio.play('radioMusic', { loop: true, vol: 0.16, bus: 'music', pos: rpos, ref: 0.5, lp: 3000 }); await G.wait(2.6);
    if (music) music.fadeTo(0.05, 0.6); await G.say('ENDB_RADIO', { pos: rpos, fx: 'radio', ref: 0.6, reverb: 0.1, who: 'Радиоведущий', after: 1.0 }); if (music) music.fadeTo(0.16, 1);
    // the rear-view mirror: adjust it, the reflection stays still
    const mir = car.rearMirror; const cv = document.createElement('canvas'); cv.width = 64; cv.height = 18; const cx = cv.getContext('2d', { willReadFrequently: true }); const tx = new THREE.CanvasTexture(cv); tx.magFilter = THREE.NearestFilter; tx.minFilter = THREE.NearestFilter; tx.generateMipmaps = false; tx.colorSpace = THREE.SRGBColorSpace;
    let smile = 0, look = { x: 0, y: 0 }; const draw = () => { cx.fillStyle = '#242a2a'; cx.fillRect(0, 0, 64, 18); cx.fillStyle = '#c0a090'; cx.fillRect(24, 1, 16, 16); cx.fillStyle = '#2a1e18'; cx.fillRect(23, 0, 18, 4); cx.fillStyle = '#fff'; cx.fillRect(27, 7, 3, 2); cx.fillRect(34, 7, 3, 2); cx.fillStyle = '#10100c'; cx.fillRect(28 + Math.round(look.x), 7 + Math.round(look.y), 1, 2); cx.fillRect(35 + Math.round(look.x), 7 + Math.round(look.y), 1, 2); cx.fillStyle = '#7a4a40'; if (smile < 0.3) cx.fillRect(29, 13, 6, 1); else { cx.fillRect(28, 13, 8, 1); cx.fillRect(27, 12, 1, 1); cx.fillRect(36, 12, 1, 1); cx.fillStyle = '#e8e8e0'; cx.fillRect(29, 14, 6, 1); } tx.needsUpdate = true; };
    const mg = car.rearMirrorGroup || mir; mir.material = new THREE.MeshBasicMaterial({ map: tx, fog: false }); mg.scale.set(1.45, 1.45, 1.45); draw(); G.sub('Зеркало заднего вида съехало.', null, 3);
    const mirP = V(0, 1.38, -0.55); await G.until(() => S.looking(mirP, { cos: 0.97, dist: 3, los: false })); G.hands.touch('R', () => mg.localToWorld(V(0.1, 0, 0.02)), 0.7, { aim: [0.5, 0.25, -1.45] }); await tween(G, 1.0, (k) => { mg.rotation.x = 0.1 * Math.sin(k * Math.PI); mg.rotation.y = 0.06 * Math.sin(k * Math.PI); }); G.audio.play('click', { pos: mirP, vol: 0.4, ref: 0.6 });
    // the reflection does not repeat his movements; its gaze stays on him wherever he turns
    const stopL = G.addTicker((dt) => { const f = P.flatForward; look.x = Math.max(-1, Math.min(1, -(P.yaw % (Math.PI * 2)) * 0.0)); look.y = 0; draw(); }); await G.wait(4.2);
    // the player may turn their head: the reflection still looks at the camera
    G.setFear(0.55); let held = 0; await G.until(() => { held += S.looking(mirP, { cos: 0.97, dist: 3, los: false }) ? G.dt : 0; return held > 2.2; }); G.audio.play('whisperEcho', { vol: 0.2, pos: mirP, ref: 0.6 });
    await G.wait(0.8); smile = 1; draw(); G.audio.play('stingerSoft', { vol: 0.7 }); G.player.shake = 0.4; await G.wait(2.4);
    G.audio.stopAll && G.audio.stopAll(); if (engine) engine.stop(0.01); G.ui.fadeInstant(1); G.audio.setAmbience({}, 0.01); await G.wait(2.5); wrapUp(G, 'КОНЕЦ');
  });

  // ======================= ENDING C — Again =======================
  S.register(32, async (G) => {
    const h = G.world.ensure('hall'), P = G.player; cleanup(G); G.lockControls(true); G.state.ending = 'C'; G.save(); if (S.cur !== 32) S.cur = 32;
    // into the chamber, she embraces him
    await G.ui.fade(1, 0.9); G.world.show('hall'); G.world.refresh && G.world.refresh(); setZ(h, HALL_MOOD); G.world.setMood(HALL_MOOD, true);
    const el = h.props.eliz || (() => { const f = makeElizabeth(); h.add(f); h.props.eliz = f; return f; })();
    h.props.glass.visible = true; h.props.crack.mesh.visible = false; for (const r of h.props.rubble) { r.g.visible = false; r.col.enabled = false; }
    for (const l of h.lamps) { l.setOn(true); l.color.set(0xe0ecea); }
    el.visible = true; P3.setFace(el, 'woman'); P3.poseFigure(el, 'stand'); el.position.set(-291.4, 0, -39); el.rotation.y = Math.PI / 2;
    P.hidden = null; P.setSeat(null); P.teleport(-289.6, h.origin.y, -39, Math.PI / 2); G.audio.setAmbience({ machine: 0.12, hum: 0.12 }, 0.5); G.audio.setReverb('lab', 0.6);
    await G.ui.fade(0, 1.2); G.setFear(0.2); await G.wait(1.0);
    const pp = el.userData.parts; const mouth = V(-290.4, h.origin.y + 1.5, -39);
    G.bg(async () => { await tween(G, 1.6, (k) => { pp.armL.sh.rotation.x = -1.5 * k; pp.armR.sh.rotation.x = -1.5 * k; pp.armL.sh.rotation.z = 0.35 * k; pp.armR.sh.rotation.z = -0.35 * k; el.position.x = -291.4 + 0.7 * k; }); });
    G.say('ENDC_01', { pos: mouth, fx: 'none', ref: 1, reverb: 0.3, who: 'Элизабет', vol: 0.95 }); await G.wait(1.8);
    // the hug: the camera moves into her arms
    const from = P.pos.clone(); await tween(G, 1.6, (k) => { P.pos.x = from.x - 0.5 * k; });
    await G.wait(1.5);
    // the installation switches on behind her
    G.audio.play('powerUp', { pos: h.W(-296, 1, -39), vol: 1, ref: 4 }); h.props.podLamp.base = 40; for (const r of h.props.rings) r.material.color.set(0xffffff);
    const pulse = G.addTicker((dt) => { for (const [i, r] of h.props.rings.entries()) { const k = 1 + 0.09 * Math.sin(G.time * 9 + i); r.scale.set(k, 1, k); } G.renderer.params.pulse = 0.5 + 0.5 * Math.sin(G.time * 9); });
    G.audio.play('machine', { vol: 0.8, pos: h.W(-296, 1.5, -39), ref: 4, reverb: 0.4 }); G.audio.play('electric', { vol: 0.7, pos: h.W(-296, 1.5, -39), ref: 4 }); G.audio.play('pulse', { vol: 1, pos: h.W(-296, 1.5, -39), ref: 4 }); P.shake = 0.5;
    await G.wait(2.2); G.renderer.params.flash = 1; await G.ui.fade(1, 1.8); pulse(); G.renderer.params.pulse = 0; G.renderer.params.flash = 0; G.audio.setAmbience({}, 0.3); G.audio.stopAll && G.audio.stopAll();
    await G.wait(4.5); // absolute silence
    // rain, the car, 23:47
    const a = G.world.ensure('ground'); G.world.show('ground'); G.world.refresh && G.world.refresh(); G.world.zoneLock = null; el.visible = false;
    for (const z of a.zones) { if (z.name === 'car') z.mood = CARM; }
    const car = a.props.car; car.setLights(true); car.wipersOn = true; car.rainOn = true; car.group.visible = true; car.rain.visible = true; car.setClock && car.setClock('23:47');
    P.teleport(-0.4, 0, 0.2, 0); P.setSeat({ pos: car.seatEye.clone(), yaw: 0, yawRange: 2.6, pitchRange: 0.85 }); P.seatInteract = false; P.fovBase = 74; G.hands.setVisible(true); G.hands.pose('R', 'wheel'); G.hands.pose('L', 'low'); G.hands.setAnchor('R', () => car.wheelPoint('R')); G.hands.setAnchor('L', () => car.wheelPoint('L'));
    G.world.zoneLock = a.zones.find((z) => z.name === 'car'); G.world.applyZone(G.world.zoneLock); G.world.rainTarget = 1; G.world.setMood(CARM, true); G.audio.setReverb('car', 0.3);
    G.audio.play('rain', { loop: true, vol: 0.5, lp: 1500, reverb: 0.1 }); await G.wait(0.1);
    const wip = G.audio.play('wipers', { loop: true, vol: 0.35, pos: V(0, 1.0, -0.9), ref: 1 }); G.audio.setAmbience({ rain: { vol: 0.5, lp: 1500 }, wind: { vol: 0.12, lp: 700 } }, 0.5);
    await G.ui.fade(0, 2.6); G.lockControls(false); P.moveLocked = true; G.hands.setVisible(true); await G.wait(5.0);
    // heavy breathing from the back seat; a quiet voice
    const back = V(-0.1, 1.0, 1.0); let br = 0; const brStop = G.addTicker((dt) => { br -= dt; if (br <= 0) { br = 2.5; G.audio.play('breathLow', { pos: back, vol: 0.85, ref: 0.5, rate: 0.75, reverb: 0.1 }); } });
    G.setFear(0.6); await G.wait(6.0);
    G.say('ENDC_02', { pos: back, fx: 'echo-whisper', ref: 0.5, reverb: 0.1, who: 'Эхо', wait: false, vol: 1.0 }); await G.wait(2.6);
    G.ui.fadeInstant(1); brStop(); G.audio.stopAll && G.audio.stopAll(); G.audio.setAmbience({}, 0.01); await G.wait(2.4); wrapUp(G, 'КОНЕЦ?');
  });
}
