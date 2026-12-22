import { CANCEL } from '../game.js';
// Items: pick-up, examine (rotate with mouse, Russian reading text), tape recorder playback, item review (Tab).
import * as THREE from 'three';
import { DOCS, TAPES } from '../data/documents.js';
import * as P from '../world/props.js';
import { mat, flat } from '../engine/textures.js';
import { tween } from './devices.js';
import { playExtra, stopExtra } from './extratapes.js';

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
  scaleOf(kind) { return { pass: 3.4, photo: 3.2, paper: 2.3, folder: 2.0, tape: 4.2, flashlight: 1.9, recorder: 1.8 }[kind] ?? 2.5; }

  // examine an item in front of the camera. resolves with the key code that closed it ('KeyR' | 'KeyE')
  async examine(keyOrDef, o = {}) {
    const G = this.G, def = typeof keyOrDef === 'string' ? this.defOf(keyOrDef) : keyOrDef;
    G.examining = true; G.lockControls(true); G.hands.both('examine'); G.ui.prompt(null);
    const mesh = this.makeMesh(def), spin = new THREE.Group(), holder = new THREE.Group(); spin.add(mesh); holder.add(spin);
    const sc = this.scaleOf(def.kind); holder.scale.setScalar(sc);
    const flatKinds = ['pass', 'photo', 'paper', 'folder', 'tape'];
    if (def.kind === 'fuse') spin.rotation.set(0.3, 0.4, 0.2); else if (flatKinds.includes(def.kind)) spin.rotation.x = Math.PI / 2 - 0.35; else if (def.kind === 'flashlight') spin.rotation.set(0.2, -0.6, 0); else spin.rotation.set(0.5, 0.3, 0);
    if (def.kind === 'recorder') spin.rotation.set(1.0, 0, 0);
    const text = def.body || ''; holder.position.set(text ? -0.09 : 0, -0.015, -0.4); G.player.camera.add(holder);
    holder.traverse((m) => { if (m.isMesh) { m.frustumCulled = false; m.renderOrder = 7; m.castShadow = false; } }); G.hands.grasp = holder;
    const hold = G.hands.reach ? G.hands.reach.side : 'R'; const home = new THREE.Vector3(hold === 'R' ? 0.2 : -0.2, -0.3, -0.38), dest = holder.position.clone(), s1 = holder.scale.x;
    G.examineLight.intensity = 7; G.audio.play(def.kind === 'tape' ? 'click' : 'paper', { vol: 0.35 });
    holder.position.copy(home); holder.scale.setScalar(s1 * 0.4); const sp0 = spin.rotation.clone();
    await tween(G, 0.4, (k) => { holder.position.lerpVectors(home, dest, k); holder.scale.setScalar(s1 * (0.4 + 0.6 * k)); spin.rotation.y = sp0.y - (1 - k) * 0.6; });
    const stop = G.frame(() => { const [dx, dy] = G.mouseDelta || [0, 0]; spin.rotation.y += dx * 0.012; spin.rotation.x += dy * 0.012; });
    const isTape = def.kind === 'tape' && G.has('recorder');
    const footer = o.footer ?? (isTape ? 'E — вставить в магнитофон · R — положить' : 'R — положить');
    let code;
    if (text) code = await G.ui.read(def.title, text, footer);
    else code = await new Promise((res) => { const h = (e) => { if (e.code === 'KeyR' || e.code === 'KeyE' || e.code === 'Escape') { window.removeEventListener('keydown', h); res(e.code); } }; setTimeout(() => window.addEventListener('keydown', h), 200); });
    stop(); { const cur = holder.position.clone(), sc0 = holder.scale.x; await tween(G, 0.28, (k) => { holder.position.lerpVectors(cur, home, k); holder.scale.setScalar(sc0 * (1 - 0.6 * k)); }); } G.player.camera.remove(holder); G.hands.grasp = null; G.examineLight.intensity = 0; G.examining = false; G.lockControls(false);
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
        // the item rises into the hand that just reached it
        { const side = G.hands.reach ? G.hands.reach.side : 'R'; const a = obj.parent, from = obj.position.clone(); G.audio.play(def.kind === 'tape' ? 'cassetteInsert' : 'paper', { vol: 0.5 });
          await tween(G, 0.28, (k) => { const tw = G.act.tip(side); const lp = a.worldToLocal(tw.clone()); obj.position.lerpVectors(from, lp, k); obj.scale.setScalar(1 - 0.35 * k); }); }
        obj.visible = false;
        G.give(key === 'flashlight' ? 'flashlight' : key);
        if (key === 'flashlight') { G.flashlight.give(); }
        let code = null;
        if (o.examine !== false) code = await this.examine(key);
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
