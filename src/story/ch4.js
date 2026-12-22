// Chapter IV — You never left this place: the archive and card 09-D with name moment N2 (11), the video tapes (12), the childhood room (13).
import * as THREE from 'three';
import { V } from './story.js';
import { TAPES } from '../data/documents.js';
import { tween } from '../interaction/devices.js';
import { runFeed, crtOn, drawClip, CLIP_LEN, drawStatic, filmsReady, FILM_RES } from '../world/feeds.js';
import { ARCH_MOOD, VHS_MOOD, CHILD_MOOD, CHILD_DARK } from '../world/areas/archive.js';

function enterArchive(G, a, key = 'passage') {
  if (G.fired('arrivedArch') && G.player.pos.lengthSq() > 0.01) G.world.addVisible('archive');
  else { G.world.show('archive'); const sp = a.spawns[key]; G.player.teleport(sp.x, sp.y, sp.z, sp.yaw); G.fire('arrivedArch'); G.world.refresh(); }
}

export function register(S) {
  // ======================= 11. the archive =======================
  S.register(11, async (G) => {
    const a = G.world.ensure('archive'), P = G.player; enterArchive(G, a);
    S.prep(11); S.equip(); G.ui.setHudVisible(true); G.hands.setVisible(true); G.world.zoneLock = null; G.setFear(0.35); G.lockControls(false);
    G.audio.setAmbience({ roomtone: 0.25, drone: 0.1 }, 3);
    setTimeout(() => { try { G.world.ensure('child'); } catch (e) { console.error(e); } }, 600);
    // (areas behind the player are no longer unloaded: their stairs and floors must stay; far areas are simply not drawn)
    const dw = a.props.doorW; dw.locked = true; dw.onLockedUse = () => G.sub('Заперто.', null, 2);
    // the card: reading it triggers name moment N2
    G.onCardRead = async () => {
      if (G.fired('n2')) return; G.fire('n2'); G.setFear(0.5); G.audio.setAmbience({ roomtone: 0.1, clockTick: 0.1 }, 2);
      await G.wait(1.8);
      // a whisper right behind the player, in Elizabeth's voice with wrong pauses
      G.audio.play('breathLow', { pos: G.behind(0.55), vol: 0.5, reverb: 0.1, rate: 0.85 }); await G.wait(0.9);
      await G.say('N2_ASK', { pos: G.behind(0.7), fx: 'echo-whisper', ref: 0.6, reverb: 0.15, who: 'Имитация Элизабет' });
      const c = await G.ui.choice('Шёпот ждёт ответа.', 'Меня зовут Даниэль.', 6);
      if (c === 'speak') { await G.say('N2_ANS', { vol: 0.8, fx: 'none', reverb: 0.1 }); G.state.names.N2 = 'spoke'; G.state.nameSpoken++; G.model.noise += 1; G.setFear(0.7); await G.wait(1.2); G.audio.play('breathLow', { pos: G.behind(0.6), vol: 0.35, rate: 0.8 }); await G.wait(1.6); }
      else { G.state.names.N2 = 'silent'; await G.wait(1.0); G.audio.play('whisperEcho', { pos: G.behind(0.5), vol: 0.6 }); await G.wait(2.2); }
      G.audio.setAmbience({ roomtone: 0.25, clockTick: 0.06 }, 3); G.save();
      dw.locked = false; G.audio.play('keycard', { pos: dw.center, vol: 0.9, ref: 6, occlude: false }); G.sub('Где-то щёлкнул замок.', null, 3.2); G.fire('n2done'); G.setFear(0.45);
      // the way on is the video archive, on the far side of the ring (the click came from there)
      S.hint(() => a.inRect('VR', P.pos), () => { G.audio.play('doorLocked', { pos: a.props.vrDoorPt, vol: 0.6, ref: 4, occlude: false }); for (const l of a.props.ringLamps) if (l.pos.x < -211) l.stutter = 1.2; }, 35, 30);
    };
    // diegetic hints: a lamp flickers over the T–Z cabinet and a drawer rattles
    const tzPos = a.props.tzPos;
    S.hint(() => G.fired('n2'), () => { const l = a.props.tzLamp; if (l) { l.mode = 'bad'; l.stutter = 1.4; } G.audio.play('drawer', { pos: tzPos, vol: 0.5, ref: 1.5 }); }, 60, 40);
    // after the whisper: the way on is the video archive, on the far side of the ring (the click came from there)
    // somebody walks the ring on the other side of the stacks, matching the player's steps (once)
    let shadowSteps = false;
    S.watch(() => {
      if (shadowSteps || !G.fired('n2done') || !a.inRect(a.props.corridors, P.pos)) return; shadowSteps = true;
      G.bg(async () => { const ox = -200 - (P.pos.x + 200), oz = -39.6 - (P.pos.z + 39.6); for (let i = 0; i < 6; i++) { G.audio.step('tile', { pos: a.W(ox + (i - 3) * 0.6 * Math.sign(ox + 200 || 1), 0.1, oz), vol: 0.7, ref: 3, occlude: false }); await G.wait(0.55); } });
    });
    await G.until(() => G.fired('n2done') && a.inRect('VR', P.pos) && P.pos.x < -215.6);
    G.story.go(12);
  });

  // ======================= 12. earlier attempts =======================
  S.register(12, async (G) => {
    const a = G.world.ensure('archive'), P = G.player; enterArchive(G, a, 'video'); G.world.addVisible('archive');
    filmsReady('gate', 'lift', 'chamber', 'home', 'director'); S.prep(12); S.equip(); G.ui.setHudVisible(true); G.world.zoneLock = null; G.setFear(0.4);
    setTimeout(() => { try { G.world.ensure('child'); } catch (e) { console.error(e); } }, 300);
    const tv = a.props.tv, tvPos = a.props.tvPos, vcrPos = a.props.vcrPos; let playing = false, watched = 0; const done = new Set();
    const play = async (i) => {
      if (playing) return; playing = true; const g = a.props.vtapes[i]; G.hands.touch('R', vcrPos, 0.3); await G.wait(0.45); g.visible = false;
      G.audio.play('cassetteInsert', { pos: vcrPos, vol: 0.7, ref: 1 }); await G.wait(0.9); const stopFeed = runFeed(G, tv, (c, t) => drawClip(c, t, i), 24, FILM_RES);
      const lp = G.audio.play('vcr', { loop: true, pos: tvPos, vol: 0.5, ref: 1 }), st = G.audio.play('static', { loop: true, pos: tvPos, vol: 0.05, ref: 1 }); G.setFear(0.5);
      const lean = G.addTicker(() => { P.focus = S.looking(V(tvPos.x, tvPos.y, tvPos.z), { cos: 0.93, dist: 3.4, los: false }) ? 27 : null; }); // he leans in to the picture
      try {
        const len = CLIP_LEN[i];
        if (i === 3) { G.bg(async () => { await G.wait(1.2); await G.say('LDAN_01', { pos: tvPos, fx: 'tape', ref: 1 }); await G.wait(2.0); await G.say('LDAN_02', { pos: tvPos, fx: 'tape', ref: 1 }); }); }
        if (i === 4) { G.bg(async () => { await G.wait(0.9); await G.say('DIR_03', { pos: tvPos, fx: 'tape', ref: 1 }); }); }
        if (i === 0) G.bg(async () => { await G.wait(7.4); G.audio.play('thunderFar', { vol: 0.3, pos: tvPos, ref: 1 }); });
        if (i === 2) G.bg(async () => { await G.wait(7.5); G.audio.play('doorClose', { pos: tvPos, vol: 0.4, ref: 1, lp: 1600 }); });
        await G.wait(len);
        G.audio.play('staticBurst', { pos: tvPos, vol: 0.5, ref: 1 });
      } finally {
        lean(); P.focus = null; stopFeed(); crtOn(tv, false); if (lp) lp.stop(0.2); if (st) st.stop(0.2); G.audio.play('tapeStop', { pos: vcrPos, vol: 0.5, ref: 1 }); g.visible = true; playing = false;
      }
      done.add(i); watched++; G.setFear(0.4);
    };
    a.props.vtapes.forEach((g, i) => a.interact({ obj: g, radius: 0.8, hitbox: [0.3, 0.12, 0.2, 0, 0.02, 0], label: () => `Вставить кассету: ${i === 4 ? 'DIRECTOR' : i === 3 ? 'HOME' : 'NOV 19 #' + (i + 1)}`, can: () => !playing && !done.has(i) && !G.examining, onUse: () => G.bg(() => play(i)) }));
    // after two or more videos an audio tape turns up on the table while nobody looks
    let t3 = 0, shown = false; const lg = a.props.log4Mesh, lgPos = a.props.log4Pos;
    S.watch((dt) => {
      if (shown || playing || watched < 2) return; t3 += dt; if (t3 < 5) return;
      if (t3 < 22 && S.looking(lgPos, { cos: 0.6, dist: 12, los: false })) return; // normally it appears while nobody looks; after 22 s it appears anyway
      shown = true; lg.visible = true; a.props.log4.enabled = true; G.audio.play('click', { pos: lgPos, vol: 0.6, ref: 1 }); a.props.vLamps[0].stutter = 1.2; G.setFear(0.55);
    });
    S.hint(() => watched >= 2 || shown, () => { G.audio.play('vcr', { pos: tvPos, vol: 0.3, ref: 1 }); a.props.vLamps[0].stutter = 1.2; }, 45, 40);
    S.hint(() => G.state.tapes.LOG4, () => { if (shown) { G.audio.play('tapeHiss', { pos: lgPos, vol: 0.35, ref: 1 }); a.props.vLamps[0].stutter = 1; } }, 40, 35);
    await G.until(() => G.state.tapes.LOG4);
    await G.wait(2.2);
    G.story.go(13);
  });

  // ======================= 13. the childhood room =======================
  S.register(13, async (G) => {
    const a = G.world.ensure('archive'), P = G.player, c = G.world.ensure('child'); enterArchive(G, a, 'video'); G.world.addVisible('archive');
    S.prep(13); S.equip(); G.ui.setHudVisible(true); G.setFear(0.5); G.world.zoneLock = null;
    // a door opens behind the player
    const cd = c.props.door; await G.wait(0.4);
    a.props.childLink.setClosed(false); G.world.addVisible('child'); G.world.refresh();
    const dp = c.props.doorPt; G.audio.play('lightsOut', { vol: 0.3, pos: dp, ref: 2 }); await G.wait(0.5); cd.setOpen(0.8, { slow: true }); G.setFear(0.3);
    G.audio.play('metalCreak', { pos: dp, vol: 0.4, ref: 2, rate: 1.2 });
    // hint to look behind: warm light spills out
    S.hint(() => c.inRect('CR', P.pos), () => { G.audio.play('birds', { pos: c.props.windowPt, vol: 0.5, ref: 2 }); a.props.vLamps[0].stutter = 1; }, 18, 25);
    await G.until(() => c.inRect('CR', P.pos) && P.pos.z < c.props.doorPt.z - 0.9);
    G.setFear(0); G.audio.setAmbience({ birds: 0.18, clockTick: 0.06, roomtone: 0.1 }, 2.5);
    // the cassette recorder on the desk plays adult Daniel's voice
    let played = false;
    G.onChildRecorder = async () => {
      if (played) return; played = true; G.hands.touch('R', c.props.dRecPos, 0.3); await G.wait(0.4);
      G.audio.play('tapePlay', { pos: c.props.dRecPos, vol: 0.6, ref: 1 }); await G.wait(1.0);
      const motor = G.audio.play('tapeMotor', { loop: true, vol: 0.4, pos: c.props.dRecPos, ref: 0.8 }); const tp = TAPES.DTAPE, gaps = tp.gaps || [];
      try { for (let i = 0; i < tp.lines.length; i++) { await G.say(tp.lines[i], { pos: c.props.dRecPos, fx: 'tape', ref: 0.9 }); await G.wait(gaps[i] ?? 0.7); } } finally { if (motor) motor.stop(0.2); }
      G.audio.play('tapeStop', { pos: c.props.dRecPos, vol: 0.5, ref: 1 }); G.fire('dtape'); await G.wait(1.6);
      // the sunlight fades; something breathes under the bed; the door opens back onto the lab
      const sun = c.props.sun, s0 = new THREE.Color(0xfff0c0), s1 = new THREE.Color(0x0c1018);
      for (const z of c.zones) z.mood = CHILD_DARK; G.world.setMood(CHILD_DARK); G.audio.setAmbience({ roomtone: 0.12, drone: 0.14 }, 6); G.setFear(0.4);
      await tween(G, 7, (k) => { sun.material.color.copy(s0).lerp(s1, k); c.props.sunLamp.base = c.props.sunLamp.base0 * (1 - k); c.props.sunLamp2.base = c.props.sunLamp2.base0 * (1 - k); });
      await G.wait(1.2); G.setFear(0.65);
      for (let i = 0; i < 3; i++) { G.audio.play('breathLow', { pos: c.props.bedPos, vol: 1.0, ref: 1.2, rate: 0.9 + i * 0.04 }); await G.wait(2.3); }
      G.audio.play('doorOpenLatch', { pos: dp, vol: 0.7, ref: 2 }); cd.setOpen(1, { slow: true }); G.fire('childDone'); G.setFear(0.5);
      a.props.vLamps.forEach((l) => { l.mode = 'bad'; });
    };
    S.hint(() => G.fired('dtape'), () => { G.audio.play('tapeHiss', { pos: c.props.dRecPos, vol: 0.35, ref: 1.2 }); c.props.sunLamp.stutter = 1; }, 40, 30);
    await G.until(() => G.fired('childDone') && a.inRect(['VR', 'VL'], P.pos));
    G.story.go(14);
  });
}
