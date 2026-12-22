// Chapter V — Mother: reality breaks down (14), the reconstruction chamber and name moment N3 (15), the truth (16), the last choice and the chase (17).
import * as THREE from 'three';
import { V } from './story.js';
import { makeFigure } from '../world/figures.js';
import { tween } from '../interaction/devices.js';
import { runFeed, drawText, drawStatic, dropFilms } from '../world/feeds.js';
import { HALL_MOOD, HALL_RED, HOME_MOOD } from '../world/areas/hall.js';
import { Chase } from '../echo/chase.js';

const SUBJECTS = ['ABBOTT, R.', 'ALVAREZ, M.', 'BENNETT, L.', 'BROOKS, T.', 'CALLOWAY, J.', 'CHEN, W.', 'DAVIS, K.', 'DONOVAN, P.', 'EDWARDS, S.', 'FARRELL, B.', 'GREENE, A.', 'HALE, D.', 'IRVING, N.', 'JENSEN, C.', 'KOWALSKI, F.', 'LAWSON, E.', 'MORGAN, H.', 'NOLAN, G.', 'OKAFOR, I.', 'PARKER, V.', 'QUINN, O.', 'REYES, A.', 'SANDERS, M.', 'TAYLOR, J.', 'UNDERWOOD, R.', 'VOSS, E.', 'WALSH, T.', 'WARD, E.', 'YOUNG, L.', 'ZIMMER, H.'];

function enterHall(G, h, key = 'hall') {
  const P = G.player; if (P.pos.x > -230 || P.pos.y > -40) { G.world.show('hall'); const sp = h.spawns[key]; P.teleport(sp.x, sp.y, sp.z, sp.yaw); G.fire('arrivedHall'); G.world.refresh(); }
  else G.world.addVisible('hall');
}
const setZoneMood = (a, m) => { for (const z of a.zones) z.mood = m; };
const getEliz = (G, h) => {
  if (h.props.eliz) return h.props.eliz;
  const f = makeFigure('elizabeth', { face: 'cry' }); f.position.set(ELIZ_FAR, 0, -39); f.rotation.y = Math.PI / 2; f.visible = false; h.add(f); h.props.eliz = f; return f;
};
// where she waits (in front of the chamber) and where she stops: close enough to lay her palm on the glass (its face is at x −282.06)
const ELIZ_FAR = -288, ELIZ_GLASS = -282.62;
const EYES = V(0, 0.088, 0.1), MOUTH = V(0, 0.012, 0.11);
// her eyes follow the player; so does her head while she still behaves like a mother (o.head 1), later only the eyes move
const elizWatch = (G, S, h, el, o) => {
  const r = el.userData.rig, hp = V(0, 0, 0), k = { y: 0, p: 0 }; const clampR = (v, m) => Math.max(-m, Math.min(m, v));
  S.watch((dt) => {
    if (!el.visible) return; const c = G.player.camera.position; r.worldOf('head', EYES, hp); const dx = c.x - hp.x, dz = c.z - hp.z; let y = Math.atan2(dx, dz) - el.rotation.y; y = Math.atan2(Math.sin(y), Math.cos(y)); const p = Math.atan2(hp.y - c.y, Math.hypot(dx, dz));
    const hy = clampR(y, 0.75) * o.head, hpit = clampR(p, 0.3) * o.head, e = 1 - Math.exp(-dt * 2.6); k.y += (hy - k.y) * e; k.p += (hpit - k.p) * e; r.head.yaw = k.y; r.head.pitch = k.p;
    r.eye.yaw = clampR(y - k.y, 0.5); r.eye.pitch = clampR(p - k.p, 0.25);
    const lp = h.props.elizLamp.pos; lp.x = Math.min(-281.2, el.position.x + 1.5); lp.y = h.origin.y + 2.25; lp.z = -38.3; // the light of the glass on her face, wherever she stands
  });
};
const makeCrack = (h, level) => {
  const c = h.props.crack; const g = c.cv.getContext('2d'); g.clearRect(0, 0, 256, 76); const rnd = (() => { let s = 12345; return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296); })();
  const n = [0, 9, 20, 38][level] || 0; g.strokeStyle = 'rgba(230,245,245,0.9)'; g.lineWidth = 1; const cx = 128, cy = 38;
  for (let i = 0; i < n; i++) { let x = cx + (rnd() - 0.5) * 8, y = cy + (rnd() - 0.5) * 6, a = rnd() * 6.283; g.beginPath(); g.moveTo(x, y); const segs = 3 + (rnd() * 5 | 0); for (let k = 0; k < segs; k++) { a += (rnd() - 0.5) * 1.1; const l = 6 + rnd() * (level * 16); x += Math.cos(a) * l; y += Math.sin(a) * l * 0.5; g.lineTo(x, y); } g.stroke(); }
  if (level >= 2) { g.fillStyle = 'rgba(220,240,240,0.10)'; g.fillRect(0, 0, 256, 76); }
  c.tex.needsUpdate = true; c.mesh.visible = level > 0; c.level = level;
};

export function register(S) {
  // ======================= 14. the collapse of reality =======================
  S.register(14, async (G) => {
    dropFilms('gate', 'lift', 'chamber', 'home', 'director', 'cam'); // the tapes are behind him: free their pictures
    const arch = G.world.ensure('archive'), h = G.world.ensure('hall'), P = G.player;
    if (P.pos.x > -150) { G.world.show('archive'); const sp = arch.spawns.video; P.teleport(sp.x, sp.y, sp.z, sp.yaw); G.fire('arrivedArch'); }
    G.world.addVisible('archive'); G.world.addVisible('hall'); G.world.refresh(); S.prep(14); S.equip(); G.ui.setHudVisible(true); G.setFear(0.55); G.world.zoneLock = null;
    arch.props.westDoor.locked = false; G.audio.setAmbience({ roomtone: 0.2, drone: 0.15 }, 3);
    const sps = h.props.cSpeakers, vpos = arch.W(-229, 2.3, -39);
    await G.wait(1.2); G.say('PA_02', { pos: vpos, fx: 'pa', wait: false, ref: 5, reverb: 0.5 });
    const siren = G.audio.play('siren', { loop: true, vol: 0.28, pos: vpos, ref: 6 });
    G.bg(async () => { // the sirens slowly turn into human voices
      await G.wait(16); if (siren) siren.fadeTo(0.001, 8); await G.wait(1);
      const pool = ['FRAG_01', 'FRAG_02', 'FRAG_03', 'FRAG_04', 'LOG1_03', 'LDAN_02', 'PH_03', 'LOG3_04']; if (G.state.names.N1 === 'spoke') pool.push('N1_ANS'); if (G.state.names.N2 === 'spoke') pool.push('N2_ANS'); pool.push('ECHO_MAMA');
      let n = 0; while (!G.fired('hallIn') && n < 14) { const id = pool[Math.floor(Math.random() * pool.length)]; const p = sps[Math.floor(Math.random() * sps.length)]; const k = Math.random();
        if (k < 0.18) G.audio.play('lullaby', { pos: p, vol: 0.3, ref: 3 }); else if (k < 0.3) G.audio.play('screamMany', { pos: p, vol: 0.12, ref: 3, rate: 1.4 });
        else G.say(id, { pos: p, fx: 'speaker', ref: 3, wait: false, reverb: 0.5 }).catch(() => {}); n++; await G.wait(5 + Math.random() * 4); }
    });
    // walking down the corridor, the concrete turns into the wallpaper of his childhood home; rooms appear; figures stand still
    let shown = 0; const segs = h.props.morph, inCorr = () => h.inRect(['K1', 'K2', 'K3', 'K4', 'K5'], P.pos);
    S.watch((dt) => {
      if (shown === 0 && !inCorr()) return;
      // the next segment changes once he is near it and not looking at it (or already standing in it)
      while (shown < segs.length) { const sg = segs[shown], d = Math.hypot(sg.c.x - P.pos.x, sg.c.z - P.pos.z); const inside = h.inRect(sg.id, P.pos) && (sg.id === 'K1' || sg.id === 'K3' || sg.id === 'K5' || (P.pos[sg.id === 'K2' || sg.id === 'K4' ? 'z' : 'x'] >= sg.a0 - 1 && P.pos[sg.id === 'K2' || sg.id === 'K4' ? 'z' : 'x'] <= sg.a1 + 1));
        if (!(inside || (d < 7.5 && !S.looking(sg.c, { cos: 0.35, dist: 40, los: false })))) break;
        sg.visible = true; G.audio.play('curtain', { pos: sg.c, vol: 0.5, ref: 3 }); h.props.cLamps.forEach((l) => { if (Math.random() < 0.5) l.stutter = 0.9; }); shown++; if (shown === 3) { setZoneMood(h, HOME_MOOD); G.world.setMood(HOME_MOOD); } }
      // a door that was not there: it appears behind him (never in view) once its stretch of corridor has turned
      for (const r of h.props.rooms) { if (r.revealed) continue; const sg = segs.find((q) => q.g === r.cover.parent); if (sg && !sg.visible) continue; const d = Math.hypot(r.trig.x - P.pos.x, r.trig.z - P.pos.z); if (d < 9 && d > 1.6 && !S.looking(r.trig, { cos: 0.5, dist: 30, los: false })) { h.props.reveal(r); r.door.setOpen(0.25, { slow: true }); G.audio.play('doorCreak_1', { pos: r.door.center, vol: 0.6, ref: 2, rate: 0.9 }); G.setFear(0.7); } }
      for (const r of h.props.rooms) if (r.revealed) for (const f of r.figures) { const fp = f.getWorldPosition(new THREE.Vector3()); if (!S.looking(fp.setY(fp.y + 1.2), { cos: 0.3, dist: 30, los: false })) { const want = Math.atan2(P.pos.x - fp.x, P.pos.z - fp.z); let da = want - f.rotation.y; da = Math.atan2(Math.sin(da), Math.cos(da)); f.rotation.y += da * Math.min(1, dt * 0.8); } }
    });
    S.hint(() => h.inRect(['K5', 'HG'], P.pos), () => { G.audio.play('lullaby', { pos: h.props.galleryDoorPt, vol: 0.35, ref: 3 }); h.props.cLamps[h.props.cLamps.length - 1].stutter = 1.2; }, 40, 35);
    await G.until(() => h.inRect('HG', P.pos) && P.pos.x < -263);
    G.fire('hallIn'); if (siren) siren.fadeTo(0.001, 2); G.story.go(15);
  });

  // ======================= 15. the reconstruction chamber =======================
  S.register(15, async (G) => {
    const h = G.world.ensure('hall'), P = G.player; enterHall(G, h, 'hall'); G.world.addVisible('hall'); S.prep(15); S.equip(); G.ui.setHudVisible(true); G.world.zoneLock = null;
    setZoneMood(h, HALL_MOOD); G.world.setMood(HALL_MOOD); G.setFear(0.45);
    const el = getEliz(G, h); const er = el.userData.rig, ew = { head: 1 }; el.visible = true; el.position.set(ELIZ_FAR, 0, -39); er.pose('stand', 0); er.face({ cry: 0.85 }, 0); er.sob = 1; er.ripple = 0; er.armDown('R', 0.01); elizWatch(G, S, h, el, ew);
    const mv = V(0, 0, 0), ev = V(0, 0, 0), mouth = () => er.worldOf('head', MOUTH, mv), eyes = () => er.worldOf('head', EYES, ev), spk = h.props.speakerPos; let crying = true, ended = false;
    // the view closes in on her face while he looks at her from the glass
    S.watch(() => { const c = P.pos; P.focus = !ended && c.x > -282 && c.x < -275 && S.looking(eyes(), { cos: 0.96, dist: 9, los: false }) ? 44 : null; });
    // walking into the open chamber leads to Ending C at once
    S.watch(() => { if (ended) return; if (P.pos.x < -287 && P.pos.z > -52) { ended = true; P.focus = null; G.state.pathC = true; G.story.go(32); } });
    h.props.recIt = h.props.recIt || null;
    // cry: sobs from her position while she cries
    let cryT = 1; G.addTicker((dt) => { if (!crying) return; cryT -= dt; if (cryT <= 0 && G.story.cur === 15) { cryT = 1.8 + Math.random() * 1.5; G.audio.play('breathLow', { pos: mouth, vol: 0.45, ref: 2, rate: 1.35, lp: 2200 }); } });
    // eye contact: hold the gaze on her eyes (the tape said so)
    let eye = 0; S.watch((dt) => { if (!crying) return; if (S.looking(eyes(), { cos: 0.99, dist: 22, los: false })) eye += dt; else eye = Math.max(0, eye - dt * 0.5); });
    await G.until(() => P.pos.x < -264 && S.looking(eyes(), { cos: 0.6, dist: 40, los: false }));
    G.setFear(0.5); await G.wait(1.0);
    const say = (id, o = {}) => G.say(id, { mouth: er, pos: mouth, fx: 'glass', ref: 2, reverb: 0.4, who: 'Элизабет', ...o });
    await say('IMIT_01', { after: 0.9 }); await say('IMIT_02', { after: 0.7 }); er.face({ cry: 0.45, smile: 0.5 }, 1.6); await say('IMIT_03', { after: 0.5 });
    // she walks to the glass and lays her palm on it
    const palm = h.W(-282.075, 1.36, -38.78);
    G.bg(async () => { er.walk(true, 0.38); await tween(G, 4.6, (k) => { const x = ELIZ_FAR + (ELIZ_GLASS - ELIZ_FAR) * k; er.advance(x - el.position.x); if (k > 0.93) er.walk(false); el.position.x = x; }); er.walk(false); if (!crying) return; er.arm('R', palm, { dir: [0.06, 1, 0], palm: [0, 0, 1], flat: 1, sec: 1.0 }); await G.wait(0.95); G.audio.play('click', { pos: palm, vol: 0.4, ref: 2 }); });
    await say('IMIT_04', { after: 0.5 }); await say('IMIT_05', { after: 1.2 });
    // N3 — the woman behind the glass asks for his name
    er.face({ smile: 0.75, cry: 0.22 }, 2.0); er.sob = 0.35; await G.say('N3_ASK', { mouth: er, pos: mouth, fx: 'glass', ref: 2, reverb: 0.4, who: 'Элизабет' });
    const c = await G.ui.choice('Она ждёт ответа.', 'Даниэль.', 6);
    if (c === 'speak') { await G.say('N3_ANS', { vol: 0.8, fx: 'none', reverb: 0.1 }); G.state.names.N3 = 'spoke'; G.state.nameSpoken++; G.model.noise += 1; } else G.state.names.N3 = 'silent';
    G.save();
    // the default timing: a few seconds of silent crying; eye contact cuts it short
    let w = 0; await G.until(() => { w += G.dt; return eye >= 3 || w > 6; }); const early = eye >= 3; G.state.eyeContact = early;
    const sp = (id, o = {}) => G.say(id, { pos: spk, fx: 'speaker', ref: 3, reverb: 0.5, who: 'Голос из динамика', ...o });
    // the sobbing stops at once, the face goes still slowly, the arm sinks
    const freeze = async () => { crying = false; er.sob = 0; er.breath = 0; ew.head = 0.25; er.face({ frozen: 1 }, 2.2); G.audio.play('click', { pos: mouth, vol: 0.5, ref: 2 }); G.audio.play('lampBuzz', { pos: mouth, vol: 0.2, ref: 2 }); await G.wait(0.9); er.armDown('R', 2.4); await G.wait(2.0); };
    if (early) { G.bg(freeze); await G.wait(0.8); G.setFear(0.7); }
    await sp('ELZS_01', { after: 0.9 }); await sp('ELZS_02', { after: 1.0 });
    if (!early) { await freeze(); G.setFear(0.75); await G.wait(1.0); }
    await sp('ELZS_03', { after: 0.7 }); await sp('ELZS_04', { after: 0.6 }); await sp('ELZS_05', { after: 0.7 }); await sp('ELZS_06', { after: 1.2 });
    // the Echo speaks from her mouth with many voices
    for (const id of ['ECHO15_01', 'ECHO15_02', 'ECHO15_03', 'ECHO15_04', 'ECHO15_05']) { er.ripple = Math.min(0.6, er.ripple + 0.12); await G.say(id, { mouth: er, pos: mouth, fx: 'echo', inhuman: 0.1 + 0.08 * G.state.nameSpoken, ref: 2, reverb: 0.5, who: 'Эхо', after: 0.8 }); G.player.shake = Math.max(G.player.shake, 0.1); }
    ended = true; P.focus = null; G.story.go(16);
  });

  // ======================= 16. the truth =======================
  S.register(16, async (G) => {
    const h = G.world.ensure('hall'), P = G.player; enterHall(G, h, 'hall'); G.world.addVisible('hall'); S.prep(16); S.equip(); G.ui.setHudVisible(true); G.setFear(0.55);
    const el = getEliz(G, h), er = el.userData.rig; el.visible = true; el.position.x = ELIZ_GLASS; er.walk(false); er.sob = 0; er.breath = 0; er.face({ frozen: 1 }, 1); er.armDown('R', 1); er.ripple = 0.4; elizWatch(G, S, h, el, { head: 0.6 }); setZoneMood(h, HALL_MOOD);
    let ended = false; S.watch(() => { if (ended) return; if (P.pos.x < -287 && P.pos.z > -52) { ended = true; G.state.pathC = true; G.story.go(32); } });
    // monitors list the stored subjects: 47 staff plus 09-D
    const mons = h.props.monitors; const lines = (off) => { const a = ['STORED SUBJECTS — 47 + 1', '']; for (let i = 0; i < 9; i++) a.push((SUBJECTS[(off + i) % SUBJECTS.length] || '').padEnd(14) + ' [STORED]'); a.push('09-D  WARD, DANIEL  [ACTIVE]'); return a; };
    runFeed(G, mons[1], (c, t) => drawText(c, lines(Math.floor(t * 1.2))), 8); runFeed(G, mons[0], (c) => drawStatic(c, 128, 96, 0.6), 10); runFeed(G, mons[2], (c, t) => drawText(c, ['ACOUSTIC INSTALLATION', 'STATUS: ' + (((t | 0) % 2) ? 'RESONANCE' : 'RESONANCE '), 'SUBJECT 09-D', 'RECONSTRUCTION: 99%', 'EXIT: PENDING', '', 'WARNING: OVERLOAD']), 6);
    G.audio.setAmbience({ machine: { vol: 0.14, lp: 900 }, hum: 0.15, drone: 0.1 }, 2);
    // gentle push toward the documents; the glass starts cracking soon after they are read
    S.hint(() => G.state.read.truth_protocol, () => { h.props.hallLamps[1].stutter = 1.4; G.audio.play('click', { pos: h.W(-268, 1, -30), vol: 0.4, ref: 2 }); }, 22, 24);
    const t0 = G.time; await G.until(() => G.state.read.truth_protocol || G.time - t0 > 55); ended = true;
    await G.wait(3.0); G.story.go(17);
  });

  // ======================= 17. the last choice =======================
  S.register(17, async (G) => {
    const h = G.world.ensure('hall'), P = G.player; enterHall(G, h, 'hall'); G.world.addVisible('hall'); S.prep(17); S.equip(); G.ui.setHudVisible(true);
    const el = getEliz(G, h), er = el.userData.rig; el.visible = true; el.position.x = ELIZ_GLASS; er.walk(false); er.sob = 0; er.breath = 0; er.face({ frozen: 1 }, 0.5); er.armDown('R', 0.5); elizWatch(G, S, h, el, { head: 1 }); const chase = (G.chase ||= new Chase(G, h)); chase.halt(); G.held = G.held || null;
    // random: one of the two routes has collapsed
    const blocked = (G.state.variants.chaseRoute || 0) % 2; for (const [i, r] of h.props.rubble.entries()) { r.g.visible = i === blocked; r.col.enabled = i === blocked; }
    const mouth = h.W(-284.3, 1.55, -39), pod = h.W(-288, 1, -39), ctrl = h.W(-281, 1.5, -96);
    // overload: emergency red lighting, sirens, pulses
    setZoneMood(h, HALL_RED); G.world.setMood(HALL_RED); for (const l of h.lamps) { if (l === h.props.podLamp || l === h.props.panelLamp) continue; l.color.set(0xff4430); l.base = Math.min(l.base, 2.6); }
    G.setFear(0.7); G.audio.setAmbience({ machine: { vol: 0.35, lp: 1500 }, hum: 0.25, drone: 0.2 }, 1.5);
    G.say('PA_03', { pos: h.W(-272, 5, -39), fx: 'pa', wait: false, ref: 6, reverb: 0.5 });
    const siren = G.audio.play('siren', { loop: true, vol: 0.3, pos: h.W(-272, 5, -39), ref: 7 });
    const pulse = S.watch((dt) => { for (const [i, r] of h.props.rings.entries()) { const k = 1 + 0.05 * Math.sin(G.time * 5 + i); r.scale.set(k, 1, k); } });
    for (let lv = 1; lv <= 3; lv++) { makeCrack(h, lv); er.ripple = lv; er.face(lv < 3 ? { frozen: 1 - lv * 0.3, scream: lv * 0.3 } : { scream: 1 }, 0.25); G.audio.play('glassCrack', { pos: h.W(-282, 2.3, -39), vol: 0.5 + lv * 0.15, ref: 3 }); P.shake = Math.max(P.shake, 0.2 + lv * 0.1); G.renderer.params.pulse = 0.8; await G.wait(2.6 - lv * 0.3); }
    // the glass shatters: the figure of Elizabeth comes apart and the Echo (final form) comes through
    G.audio.play('glassShatter', { pos: h.W(-282, 2.3, -39), vol: 1, ref: 4 }); G.renderer.params.flash = 0.8; P.shake = 0.8;
    h.props.glass.visible = false; h.props.glassCol.enabled = false; h.props.crack.mesh.visible = false; chase.shatter(); el.visible = false; if (G.world.refresh) G.world.refresh();
    G.audio.play('screamMany', { pos: pod, vol: 0.6, ref: 4 }); await G.wait(1.4);
    chase.begin('WM'); G.say('ECHO17_01', { mouth: G.echo.rig, pos: G.echo.group, fx: 'echo', inhuman: 0.3, wait: false, ref: 3 });
    // controls: Q throws a picked-up object to make a noise; the tape recorder on the gallery table is a decoy
    S.watch(() => { if (G.input.pressed('KeyQ') && G.held && !G.examining) chase.throwHeld(); });
    if (!h.props.rcIt && h.props.rcMesh) { let on = false; h.props.rcIt = h.interact({ obj: h.props.rcMesh, radius: 0.9, hitbox: [0.4, 0.25, 0.3, 0, 0.05, 0], label: () => (on ? 'Магнитофон' : 'Включить магнитофон (отвлечь)'), can: () => !on, onUse: () => { on = true; G.hands.gesture('R', 'reach', 0.5); G.audio.play('tapePlay', { pos: h.props.rcPos, vol: 0.8, ref: 2 }); const m = G.audio.play('radioMusic', { loop: true, vol: 0.9, pos: h.props.rcPos, ref: 3 }); let n = 0; const stop = G.addTicker((dt) => { n += dt; if (n > 1) { n = 0; chase.hear(h.props.rcPos, 1); } }); setTimeout(() => { stop(); if (m) m.stop(0.5); on = false; }, 12000); } }); }
    // collapse: debris falls in the corridors while the player is in them
    let collT = 8; const dust = S.watch((dt) => { if (P.pos.z > -58 || chase.state === 'catching') return; collT -= dt; if (collT <= 0) { collT = 9 + Math.random() * 7; const f = P.flatForward, p = V(P.pos.x + f.x * 5, P.pos.y + 2.6, P.pos.z + f.z * 5); G.audio.play('concrete', { pos: p, vol: 0.9, ref: 3 }); P.shake = Math.max(P.shake, 0.35); const m = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.3, 0.4), new THREE.MeshLambertMaterial({ color: 0x8a8a82 })); m.position.copy(p); G.scene.add(m); const from = p.y; tween(G, 0.5, (k) => { m.position.y = from - (from - (P.pos.y + 0.15)) * k * k; }).then(() => { G.audio.play('throwHit', { pos: m.position, vol: 0.7, ref: 2 }); setTimeout(() => G.scene.remove(m), 12000); }); } });
    // the panel: lock A when the Echo already knows his name
    const locked = G.state.nameSpoken >= 2; let arrived = false;
    const scr = h.props.panelScreen; const paint = (extra) => drawText;
    runFeed(G, scr, (c, t) => drawText(c, locked ? ['ACOUSTIC INSTALLATION', 'OVERLOAD  100%', '', 'VOICE OVERRIDE —', 'WARD, DANIEL', '', 'DESTRUCT: LOCKED'] : ['ACOUSTIC INSTALLATION', 'OVERLOAD  100%', '', 'SELECT ACTION:', '1 DESTRUCT', '2 EXIT', '3 OPEN CHAMBER'], 128, 96, locked ? 'rgba(255,120,100,.95)' : 'rgba(120,255,160,.9)'), 6);
    const B = h.props.buttons; B.A.canUse = null;
    // a locked destruct button says so before it is pressed: greyed cap and a «заблокировано» prompt
    if (locked) { B.A.it.label = () => 'Аварийное уничтожение установки — заблокировано'; const cap = B.A.mesh.userData.cap; if (cap) cap.traverse((m) => { if (m.isMesh) { m.material = m.material.clone(); m.material.color.set(0x4a4644); if (m.material.emissive) m.material.emissive.set(0); } }); }
    let chosen = false;
    G.onPanel = async (k) => {
      if (!arrived || chosen) return;
      if (k === 'A' && locked) { G.audio.play('denied', { pos: ctrl, vol: 0.6, ref: 2 }); G.player.shake = 0.15; if (!G.fired('lockSaid')) { G.fire('lockSaid'); G.say('ECHO_LOCK', { pos: ctrl, fx: 'none', ref: 3, reverb: 0.5, who: 'Эхо', vol: 1.0, wait: false }); } G.sub('Панель отвечает голосом Даниэля.', null, 3); return; }
      chosen = true; chase.halt(); G.echo.hide(); G.audio.play('powerUp', { pos: ctrl, vol: 0.9, ref: 3 }); await G.wait(0.4); G.story.go(k === 'A' ? 30 : k === 'B' ? 31 : 32);
    };
    // hints: the siren is loudest toward the control room, and the free route flickers
    S.hint(() => P.pos.z < -60 || arrived, () => { G.audio.play('siren', { pos: h.W(-281, 1.8, -96), vol: 0.5, ref: 4 }); const rt = blocked === 0 ? h.props.routeB : h.props.routeA; rt.lamps.forEach((l) => { l.stutter = 1.1; }); }, 30, 28);
    // arrival at the panel: the Echo stops at the doorway and waits
    await G.until(() => P.pos.z < -91 && P.pos.z > -103 && P.pos.x > -299 && P.pos.x < -263);
    arrived = true; chase.setPaused(true); const door = chase.nearestNode(P.pos.x, P.pos.z).k; const en = P.pos.x > -281 ? chase.node('CB') : chase.node('CA'); G.echo.place(en.x, h.origin.y, en.z + 1.5, 0); G.echo.faceTo(P.pos); G.echo.show(); G.setFear(0.95); G.player.shake = 0.3;
    if (siren) siren.fadeTo(0.12, 2); await G.wait(0.8);
    if (locked) { G.fire('lockSaid'); G.say('ECHO_LOCK', { mouth: G.echo.rig, pos: G.echo.group, fx: 'none', ref: 3, reverb: 0.5, who: 'Эхо', wait: false }); await G.wait(3.5); }
    G.say('ECHO17_04', { mouth: G.echo.rig, pos: G.echo.group, fx: 'echo', inhuman: 0.9, wait: false, ref: 3 });
    G.sub('Выберите на панели.', null, 4);
    await G.until(() => chosen);
  });
}
