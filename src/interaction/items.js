import { CANCEL } from '../game.js';
// Items: pick-up, examine (rotate with mouse, Russian reading text), tape recorder playback, item review (Tab).
import * as THREE from 'three';
import { DOCS, TAPES } from '../data/documents.js';
import * as P from '../world/props.js';
import { mat, flat } from '../engine/textures.js';
import { tween } from './devices.js';
import { playExtra, stopExtra } from './extratapes.js';

const PAGE_AIM = [0.55, 0.76, -2.64]; // fingers behind the page, thumb in front, pointing in and up

export function flashlightMesh() {
  const g = new THREE.Group();
  const body = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.026, 0.2, 8), mat('metalDark', { color: 0x889088 })); body.rotation.x = Math.PI / 2;
  const head = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.028, 0.06, 8), mat('metalDark', { color: 0x666c66 })); head.rotation.x = Math.PI / 2; head.position.z = -0.12;
  const lens = new THREE.Mesh(new THREE.CircleGeometry(0.036, 8), new THREE.MeshBasicMaterial({ color: 0x555550 })); lens.position.z = -0.151; lens.rotation.y = Math.PI;
  g.add(body, head, lens); g.rotation.x = 0; return g;
}

export class Items {
  constructor(G) {
    this.G = G; this.busy = false; this.playing = false; this.reviewList = []; this.reviewIdx = 0; G.reviewItems = () => this.review();
    this.queued = new Set(); this.heldT = {};
    // self-repair: a tape the player took but never heard (e.g. a save from before tapes queued) plays by itself, so the story
    // can never wait forever on a tape that is already in the pocket
    G.addTicker && G.addTicker((dt) => {
      if (!G.started || G.paused || this.playing || this.busy || G.examining || (G.audio && G.audio.speaking > 0)) return;
      for (const k of Object.keys(TAPES)) {
        if (TAPES[k].extra) continue; // the optional tapes play only when the player puts them in
        if (!G.state.items[k] || (G.state.tapes && G.state.tapes[k]) || this.queued.has(k)) { delete this.heldT[k]; continue; }
        this.heldT[k] = (this.heldT[k] || 0) + dt; if (this.heldT[k] > 3) { delete this.heldT[k]; this.playTape(k).catch(() => {}); return; }
      }
    });
  }

  defOf(key) {
    const G = this.G;
    if (key === 'flashlight') return { key, name: 'Фонарик', kind: 'flashlight', title: 'ФОНАРИК', body: '' };
    if (key === 'recorder') return { key, name: 'Кассетный магнитофон', kind: 'recorder', title: 'МАГНИТОФОН', body: 'Старый карманный магнитофон. Батарейки ещё держат.' };
    if (TAPES[key]) { const lab = TAPES[key].label.filter((q) => q).join(' · '); return { key, name: 'Кассета', kind: 'tape', tape: key, title: 'КАССЕТА', body: `${lab ? `Надпись на этикетке: ${lab}` : 'На кассете нет надписи.'}\n\n(E — вставить в магнитофон)` }; }
    return DOCS[key] ? { key, ...DOCS[key] } : { key, name: key, kind: 'paper', title: key, body: '' };
  }
  makeMesh(def) { const m = this._makeMesh(def); if (m) m.userData.item = def.key || true; return m; } // .item: drawer clutter keeps clear of it
  _makeMesh(def) {
    switch (def.kind) {
      case 'flashlight': return flashlightMesh();
      case 'recorder': return P.recorderMesh();
      case 'pass': return P.passMesh();
      case 'photo': return P.photoMesh(def.key === 'photo09d' ? 'child' : 'mother');
      case 'tape': return P.tapeMesh(TAPES[def.tape].label);
      case 'fuse': { const g = new THREE.Group(); const c = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.07, 8), mat('metal', { color: 0xc8c0a0 })); c.rotation.z = Math.PI / 2; const e1 = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 0.012, 8), mat('metal', { color: 0x998866 })); e1.rotation.z = Math.PI / 2; e1.position.x = 0.036; const e2 = e1.clone(); e2.position.x = -0.036; g.add(c, e1, e2); return g; }
      case 'folder': return P.folderMesh((def.print || ['FILE'])[0]);
      default: return P.paperMesh(def.print || ['DOCUMENT']);
    }
  }
  // how each kind of item is held up: its size next to the hands, how far from the eyes, the turn it is read at, and the grip.
  // aim: the hand's direction (camera space, right hand); point: where on the hand the spot lies [y, z]; half: half its width in metres (mesh space);
  // y: the height of the spot; two: held with both hands
  heldAs(kind) {
    const page = { aim: PAGE_AIM, point: [-0.019, -0.097], grip: 0.02, thumb: 0.7, base: [Math.PI / 2 - 0.35, 0, 0] };
    return {
      paper: { ...page, sc: 1.45, z: -0.4, half: 0.075, spot: [0, 0, 0.02], two: true }, folder: { ...page, sc: 1.35, z: -0.42, half: 0.085, spot: [0, 0, 0.03], two: true, point: [-0.023, -0.09] },
      pass: { ...page, sc: 1.7, z: -0.3, half: 0.0425, spot: [0, 0, 0.012], grip: 0.08, thumb: 0.8 }, photo: { ...page, sc: 1.7, z: -0.32, half: 0.05, spot: [0, 0, 0.034] }, tape: { ...page, sc: 1.55, z: -0.32, half: 0.05, spot: [0, -0.003, 0.012], point: [-0.03, -0.1], grip: 0.06, thumb: 0.55 },
      recorder: { ...page, sc: 1.05, z: -0.4, half: 0.11, spot: [0, 0, 0.012], two: true, point: [-0.05, -0.095], grip: 0.12, thumb: 0.3, base: [1.05, 0, 0] },
      flashlight: { sc: 1.2, z: -0.4, half: 0.035, spot: [0, 0, 0.02], along: true, aim: [0.55, 0.28, -0.12], point: [-0.042, -0.082], grip: 0.74, thumb: 0.7, base: [0.1, 1.85, 0] },
      fuse: { ...page, sc: 1.5, z: -0.3, half: 0.034, spot: [0, 0, 0], aim: [0.3, 0.5, -1.9], point: [-0.036, -0.12], grip: 0.42, thumb: 0.5, base: [0.3, 0.2, 0.1] },
    }[kind] || { ...page, sc: 1.5, z: -0.38, half: 0.07, spot: [0, 0, 0.02] };
  }

  // examine an item in front of the camera. resolves with the key code that closed it ('KeyR' | 'KeyE').
  // o.from: the object in the world it is lifted from (the hand that touched it brings it up); without it, it comes up from below, already in hand
  async examine(keyOrDef, o = {}) {
    const G = this.G, H = G.hands, def = typeof keyOrDef === 'string' ? this.defOf(keyOrDef) : keyOrDef, as = this.heldAs(def.kind), cam = G.player.camera;
    G.examining = true; G.lockControls(true); G.ui.prompt(null);
    const mesh = this.makeMesh(def), spin = new THREE.Group(), turn = new THREE.Group(), holder = new THREE.Group(); spin.add(mesh); turn.add(spin); holder.add(turn); spin.rotation.set(...as.base); spin.updateMatrix();
    const text = def.body || '', dest = new THREE.Vector3(text ? -0.09 : 0, text ? 0.005 : -0.015, as.z), low = new THREE.Vector3(dest.x * 0.5, -0.56, as.z * 0.9), q1 = new THREE.Quaternion(), q0 = new THREE.Quaternion(), p0 = low.clone(); let s0 = as.sc;
    cam.add(holder); holder.traverse((m) => { if (m.isMesh) { m.frustumCulled = false; m.renderOrder = 7; m.castShadow = false; } });
    const side = (H.reach && H.reach.want && H.reach.side) || 'R';
    if (o.from) { o.from.updateWorldMatrix(true, false); cam.updateMatrixWorld(true); const m = new THREE.Matrix4().copy(cam.matrixWorld).invert().multiply(o.from.matrixWorld), sv = new THREE.Vector3(); m.decompose(p0, q0, sv); q0.multiply(spin.quaternion.clone().invert()); s0 = sv.x; o.from.visible = false; }
    holder.position.copy(p0); holder.quaternion.copy(q0); holder.scale.setScalar(s0);
    // the spots the hands hold: the side edges (a flashlight: round its body)
    const spot = (k) => { const v = new THREE.Vector3(...as.spot); if (as.along) v.z += as.half; else v.x += as.half * k; return v.applyMatrix4(spin.matrix); }, both = as.two && !G.player.seat;
    H.grasp = { obj: holder, turn, at: { R: both || side === 'R' ? spot(1) : null, L: both || side === 'L' ? spot(-1) : null }, aim: as.aim, point: as.point, grip: as.grip, thumb: as.thumb }; H.takeOver(); H.both('examine');
    G.examineLight.intensity = 0; G.audio.play(def.kind === 'tape' ? 'click' : 'paper', { vol: 0.35 });
    await tween(G, o.from ? 0.55 : 0.42, (k) => { holder.position.lerpVectors(p0, dest, k); if (o.from) holder.position.y += Math.sin(k * Math.PI) * 0.03; holder.quaternion.slerpQuaternions(q0, q1, k); holder.scale.setScalar(s0 + (as.sc - s0) * k); G.examineLight.intensity = 7 * k; });
    let tx = 0, ty = 0; const lim = (v, m) => Math.max(-m, Math.min(m, v)); // turned in the hands with the mouse, as far as wrists turn
    const stop = G.frame(() => { const [dx, dy] = G.mouseDelta || [0, 0]; ty = lim(ty + dx * 0.008, 0.75); tx = lim(tx + dy * 0.008, 0.55); turn.rotation.y += (ty - turn.rotation.y) * 0.25; turn.rotation.x += (tx - turn.rotation.x) * 0.25; });
    const isTape = def.kind === 'tape' && G.has('recorder');
    const footer = o.footer ?? (isTape ? 'E — вставить в магнитофон · R — положить' : 'R — положить');
    let code;
    if (text) code = await G.ui.read(def.title, text, footer);
    else code = await new Promise((res) => { const h = (e) => { if (e.code === 'KeyR' || e.code === 'KeyE' || e.code === 'Escape') { window.removeEventListener('keydown', h); res(e.code); } }; setTimeout(() => window.addEventListener('keydown', h), 200); });
    stop(); { const cur = holder.position.clone(), li = G.examineLight.intensity; await tween(G, 0.32, (k) => { holder.position.lerpVectors(cur, low, k); G.examineLight.intensity = li * (1 - k); }); } cam.remove(holder); H.grasp = null; G.examineLight.intensity = 0; G.examining = false; G.lockControls(false);
    G.hands.pose('L', 'rest'); G.hands.pose('R', G.flashlight.has ? (G.flashlight.on ? 'flash' : 'carry') : 'rest');
    G.audio.play('paper', { vol: 0.2 });
    if (!this.reviewList.includes(def.key) && !['flashlight', 'recorder'].includes(def.key) && def.kind !== 'tape') { this.reviewList.push(def.key); G.state.read[def.key] = true; }
    return code;
  }
  async review() {
    const G = this.G; if (G.examining || G.ui.blocking || !this.reviewList.length) return;
    const key = this.reviewList[this.reviewIdx++ % this.reviewList.length]; await this.examine(key);
  }

  // create an interactable pick-up. obj: Object3D already placed in area. o: {label, onTaken, examine, tape, after}
  pickup(area, key, obj, o = {}) {
    const G = this.G, def = this.defOf(key);
    const it = area.interact({
      obj, radius: 0.6, hitbox: o.hitbox ?? [0.35, 0.25, 0.35, 0, 0.03, 0],
      label: () => `${def.kind === 'tape' ? 'Взять кассету' : 'Взять'}: ${def.name}`,
      onUse: async () => {
        if (this.busy) return; this.busy = true; it.enabled = false;
        // the hand that just reached it lifts it: straight up to the eyes, or into the pocket when it is not looked at
        G.audio.play(def.kind === 'tape' ? 'cassetteInsert' : 'paper', { vol: 0.5 });
        if (o.examine === false) { const side = G.hands.reach ? G.hands.reach.side : 'R', a = obj.parent, from = obj.position.clone(); await tween(G, 0.28, (k) => { const lp = a.worldToLocal(G.act.tip(side)); obj.position.lerpVectors(from, lp, k); obj.scale.setScalar(1 - 0.35 * k); }); obj.visible = false; }
        G.give(key === 'flashlight' ? 'flashlight' : key);
        if (key === 'flashlight') { G.flashlight.give(); }
        let code = null;
        if (o.examine !== false) code = await this.examine(key, { from: obj });
        if (def.kind === 'tape' && o.examine !== false && code !== 'KeyE') { obj.visible = true; it.enabled = true; delete G.state.items[key]; this.busy = false; G.audio.play('paper', { vol: 0.3 }); return; } // R puts the tape back
        if (key === 'recorder') G.give('recorder');
        this.busy = false;
        if (o.onTaken) await o.onTaken(code);
        if (def.kind === 'tape' && code === 'KeyE') await this.playTape(def.tape);
        if (o.after) o.after();
      },
    });
    it.hold = 0.35; it.holdMin = 0.25; it.reachDist = 0.62;
    return it;
  }

  stopExtra() { stopExtra(this); }
  // play a tape in the player's recorder: positional audio at the recorder in hand
  async playTape(key, o = {}) {
    const G = this.G, tape = TAPES[key]; if (!tape) return;
    if (tape.extra) { // an optional tape: it stops another optional one, and waits for a story tape to finish
      if (this.extraPlaying) { stopExtra(this); while (this.extraPlaying) await new Promise((r) => setTimeout(r, 60)); }
      while (this.playing) await new Promise((r) => setTimeout(r, 150));
      return playExtra(this, key);
    }
    if (this.queued.has(key) || (G.state.tapes && G.state.tapes[key] && !o.again)) return;
    this.stopExtra(); // a story tape always comes first
    this.queued.add(key);
    // another tape is still playing: this one waits its turn (it used to be dropped, which could stop the story)
    while (this.playing) await new Promise((r) => setTimeout(r, 150));
    this.playing = true;
    const rec = P.recorderMesh(); rec.userData.stow = true; G.hands.hold('L', rec, [0, -0.05, -0.055], [0, 0, Math.PI]); G.hands.pose('L', 'tape'); const recP = G.hands.chest; // carried out of view; heard from the chest
    rec.traverse((m) => { if (m.isMesh) { m.castShadow = false; } });
    let motor = null; const gaps = tape.gaps || [];
    try { // everything inside: a scene change mid-tape must still give the recorder back and free the player
      if (!G.player.seat) G.hands.peekFor('L', 'tapePeek', 1.7); // the recorder comes up: the cassette goes in, PLAY is pressed, it goes down again
      await G.wait(0.35); G.audio.play('cassetteInsert', { vol: 0.5 }); await G.wait(0.7); G.audio.play('tapePlay', { vol: 0.5 });
      rec.userData.led.material.color.set(0xff2200);
      motor = G.audio.play('tapeMotor', { loop: true, vol: 0.5, pos: recP, ref: 0.5 });
      if (tape.cap) { G.sub(tape.cap, null, 3.2); await G.wait(3.0); } else await G.wait(0.8);
      for (let i = 0; i < tape.lines.length; i++) { await G.say(tape.lines[i], { pos: recP, fx: o.fx ?? 'tape', ref: 0.5 }); await G.wait(gaps[i] ?? 0.7); }
    } catch (e) { if (e !== CANCEL) throw e; } finally {
      if (motor) motor.stop(0.15); G.audio.play('tapeStop', { vol: 0.5 });
      rec.userData.led.material.color.set(0x331100);
      await G.wait(0.4).catch(() => {}); G.hands.release('L'); G.hands.pose('L', 'rest'); G.state.tapes[key] = true; this.queued.delete(key); this.playing = false; G.save && G.save();
    }
  }
}
