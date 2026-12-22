// The Echo's chase AI (Scene 17): perception (sight / hearing), path-finding on a hand-made node graph, door opening,
// hiding-spot checks that learn from reuse, noise distractions, and the catch screamer that never resets progress.
import * as THREE from 'three';
import { V } from '../story/story.js';

const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

export class Chase {
  constructor(G, hall) {
    this.G = G; this.a = hall; this.echo = G.echo; this.state = 'idle'; this.t = 0; this.pathNodes = []; this.pi = 0; this.target = null; this.lastSeen = null;
    this.speed = 3.2; this.lineT = 6; this.lineN = 0; this.doorWait = 0; this.withdrawT = 0; this.checkT = 0; this.checking = null;
    this.catches = 0; this.crumbs = []; this.crumbT = 0; this.noiseEvents = []; this.shattered = false; this.paused = false; this.lostT = 0; this.sawT = 0; this.active = false; this.curNode = null;
    this.stop = G.addTicker((dt) => { if (this.active) this.update(dt); });
    G.onHide = (st, entered) => { if (entered) this.hideSince = this.t; };
    this.nodeList = Object.entries(hall.nodes).map(([k, p]) => ({ k, x: p[0] + hall.origin.x, z: p[1] + hall.origin.z }));
    this._buildAdj();
  }
  _buildAdj() {
    this.adj = {}; for (const n of this.nodeList) this.adj[n.k] = [];
    const add = ([p, q]) => { if (!this.adj[p] || !this.adj[q]) return; if (!this.adj[p].includes(q)) this.adj[p].push(q); if (!this.adj[q].includes(p)) this.adj[q].push(p); };
    this.a.edges.forEach(add); if (this.shattered) this.a.glassEdges.forEach(add);
  }
  shatter() { this.shattered = true; this._buildAdj(); }
  node(k) { return this.nodeList.find((n) => n.k === k); }
  nearestNode(x, z) { let b = null, bd = 1e9; for (const n of this.nodeList) { const d = Math.hypot(n.x - x, n.z - z); if (d < bd) { bd = d; b = n; } } return b; }
  path(fromK, toK) { // BFS
    if (fromK === toK) return [fromK]; const prev = { [fromK]: null }, q = [fromK];
    while (q.length) { const c = q.shift(); if (c === toK) break; for (const nb of this.adj[c] || []) { if (nb in prev) continue; if (this.blockedNode(nb)) continue; prev[nb] = c; q.push(nb); } }
    if (!(toK in prev)) return [fromK]; const out = []; for (let c = toK; c; c = prev[c]) out.unshift(c); return out;
  }
  blockedNode(k) { // rubble blocks the middle of one route
    const r = this.a.props.rubble.find((x) => x.col.enabled); if (!r) return false; return r.name === 'A' ? k === 'A2' : k === 'B2';
  }

  // ---------- control ----------
  begin(node = 'WC') {
    const n = this.node(node); this.echo.setForm('final'); this.echo.setPose('reach', 0); this.echo.place(n.x, this.a.origin.y, n.z, 0); this.echo.show(); this.echo.light.intensity = 1.5; this.echo.lookAt = true;
    this.active = true; this.state = 'hunt'; this.paused = false; this.curNode = node; const PP = this.playerPos(); this.lastSeen = { x: PP.x, z: PP.z }; this.sawT = 0; this.repath(); this.G.setFear(0.8);
  }
  halt() { this.active = false; this.state = 'idle'; }
  setPaused(v) { this.paused = v; }
  hear(pos, strength = 1) { this.noiseEvents.push({ pos: pos.clone(), s: strength, t: 0 }); }
  get pos() { return this.echo.group.position; }
  playerPos() { return this.G.player.pos; }

  // ---------- perception ----------
  sees() {
    const G = this.G, P = G.player; if (P.hidden || G.hiding) return false;
    const e = this.pos, d = Math.hypot(P.pos.x - e.x, P.pos.z - e.z); const fl = G.flashlight.on && G.flashlight.spot.intensity > 2;
    const range = (fl ? 24 : 11) + G.state.nameSpoken * 1.5 + (P.crouching ? -3 : 0); if (d > range || Math.abs(P.pos.y - e.y) > 1.5) return false;
    const eye = V(e.x, e.y + 1.7, e.z), pe = V(P.pos.x, P.pos.y + (P.crouching ? 0.8 : 1.4), P.pos.z); return !G.world.rayBlocked(eye, pe, true);
  }
  hears() {
    const G = this.G, P = G.player; if (P.hidden || G.hiding) return false; const e = this.pos, d = Math.hypot(P.pos.x - e.x, P.pos.z - e.z);
    const mult = 1 + 0.12 * G.state.nameSpoken + (G.model.runs > 20 ? 0.15 : 0); const rad = (P.running ? 15 : P.crouching ? 2.2 : 5.5) * mult * (P.moving ? 1 : 0.25);
    return d < rad;
  }

  // ---------- movement ----------
  repath() {
    const P = this.playerPos(), tgt = this.target || { x: P.x, z: P.z }; const to = this.nearestNode(tgt.x, tgt.z), e = this.pos;
    const W = this.G.world; let cands = this.nodeList.filter((n) => Math.hypot(n.x - e.x, n.z - e.z) < 24 && !W.rayBlocked(V(e.x, e.y + 1.2, e.z), V(n.x, e.y + 1.2, n.z), true));
    if (!cands.length) cands = [...this.nodeList].sort((a, b) => Math.hypot(a.x - e.x, a.z - e.z) - Math.hypot(b.x - e.x, b.z - e.z)).slice(0, 2);
    let best = null, bc = 1e9;
    for (const c of cands) { const p = this.path(c.k, to.k); let cost = Math.hypot(c.x - e.x, c.z - e.z); for (let i = 1; i < p.length; i++) { const a = this.node(p[i - 1]), b = this.node(p[i]); cost += Math.hypot(a.x - b.x, a.z - b.z); } if (cost < bc) { bc = cost; best = p; } }
    this.pathNodes = best; this.pi = 0; while (this.pi < best.length - 1 && Math.hypot(this.node(best[this.pi]).x - e.x, this.node(best[this.pi]).z - e.z) < 0.9) this.pi++; this.repathT = 0.7;
  }
  moveToward(x, z, dt, speed) {
    const p = this.pos, dx = x - p.x, dz = z - p.z, d = Math.hypot(dx, dz); if (d < 0.05) return 0;
    const step = Math.min(d, speed * dt); p.x += (dx / d) * step; p.z += (dz / d) * step;
    const want = Math.atan2(dx, dz); let cur = this.echo.group.rotation.y; let da = want - cur; da = Math.atan2(Math.sin(da), Math.cos(da)); this.echo.group.rotation.y = cur + da * Math.min(1, dt * 7);
    return step;
  }
  doorsAhead(x, z) { // a closed door within 1.6 m in the direction of travel
    const p = this.pos; for (const route of [this.a.props.routeA, this.a.props.routeB]) for (const d of route.doors) { if (d.removed || d.amount > 0.5) continue; const c = d.center; if (Math.hypot(c.x - p.x, c.z - p.z) < 1.7 && Math.hypot(c.x - x, c.z - z) < Math.hypot(c.x - p.x, c.z - p.z) + 0.3) return d; }
    return null;
  }
  animate(dt, moving, speed) {
    // long steps when it hunts, shorter ones when it searches; each footstep is heard when that foot lands
    const r = this.echo.rig; r.walk(moving, clamp(0.3 + speed * 0.095, 0.4, 0.64)); r.onStep = this.stepSound ||= () => { if (!this.active) return; const tile = this.pos.x > -282 && this.pos.z > -56; this.G.audio.step(tile ? 'tile' : 'concrete', { pos: this.echo.group, vol: 0.95, ref: 1.2, rate: 0.85 }); };
    if (moving) r.advance(speed * dt);
  }
  say() {
    const G = this.G, ids = ['ECHO17_01', 'ECHO17_02', 'ECHO17_03', 'ECHO17_04']; let id = ids[Math.min(ids.length - 1, this.lineN++ % 4 === 3 && this.lineN > 6 ? 3 : Math.floor(Math.random() * 3))];
    // the more the player has spoken their name, the more often the Echo uses Daniel's own voice
    if (id !== 'ECHO17_04' && Math.random() < [0.08, 0.3, 0.55, 0.75][Math.min(3, G.state.nameSpoken | 0)]) id += 'D';
    G.say(id, { mouth: this.echo.rig, pos: this.echo.group, fx: 'echo', inhuman: clamp(0.15 + this.catches * 0.15 + this.t / 240, 0, 1), wait: false, ref: 3, reverb: 0.4, rate: 0.96 + Math.random() * 0.08 }).catch(() => {});
    if (G.state.nameSpoken >= 2 && Math.random() < 0.6) G.say('ECHO17_03D', { pos: this.echo.group, fx: 'none', wait: false, ref: 3, reverb: 0.4, vol: 0.5, rate: 1.1, who: 'Эхо' }).catch(() => {});
  }

  update(dt) {
    const G = this.G, P = G.player; this.t += dt;
    // breadcrumbs for the "step back" after being caught
    this.crumbT -= dt; if (this.crumbT <= 0) { this.crumbT = 0.5; this.crumbs.push(P.pos.clone()); if (this.crumbs.length > 40) this.crumbs.shift(); }
    for (const n of this.noiseEvents) n.t += dt; this.noiseEvents = this.noiseEvents.filter((n) => n.t < 0.2);
    if (this.paused || this.state === 'catching') { this.animate(dt, false, 0); return; }
    if (this.state === 'withdrawn') { this.withdrawT -= dt; this.animate(dt, false, 0); if (this.withdrawT <= 0) this.reenter(); return; }
    const e = this.pos, dist = Math.hypot(P.pos.x - e.x, P.pos.z - e.z);
    const sees = this.sees(); if (sees) { this.lastSeen = { x: P.pos.x, z: P.pos.z }; this.sawT = 0; if (this.state !== 'hunt') { this.state = 'hunt'; this.repath(); this.say(); } } else this.sawT += dt;
    if (!sees && this.hears() && this.state !== 'check') { this.lastSeen = { x: P.pos.x, z: P.pos.z }; if (this.state === 'search') this.state = 'hunt'; }
    for (const n of this.noiseEvents) { if (this.state !== 'check' && !sees) { this.target = { x: n.pos.x, z: n.pos.z }; this.state = 'investigate'; this.repath(); } }
    // hiding spot check: it learns - a reused spot is much more likely to be opened
    if ((P.hidden || G.hiding) && this.state !== 'check' && this.hideSince !== undefined) {
      const spot = G.hiding && G.hiding.spot; const sp = spot ? spot.group.getWorldPosition(new THREE.Vector3()) : null; const dsp = sp ? Math.hypot(sp.x - e.x, sp.z - e.z) : 99;
      if (sp && dsp < 7.5 && (this.state === 'hunt' || this.state === 'search') && !this.checked) { const used = G.model.hiding[G.hiding.id] || 1; const p = clamp(0.18 + 0.32 * (used - 1) + 0.04 * G.state.nameSpoken, 0.15, 0.9); this.checking = { sp, spot, open: Math.random() < p }; this.state = 'check'; this.checkT = 0; this.checked = true; }
    }
    if (!P.hidden && !G.hiding) this.checked = false;
    // the Echo's focus drifts: if it lost the player for long it searches around, then comes back
        if (this.state === 'hunt' && !sees && this.sawT > 9) { this.state = 'search'; this.sawT = 0; this.target = this.randomNode(); this.repath(); }
    // behaviour model: standing still for long -> it finds you; flashlight use widens sight (handled above)
    this.idleCool = (this.idleCool || 0) - dt; if (P.idle > 14 && !sees && this.state === 'search' && this.idleCool <= 0) { this.idleCool = 14; this.target = { x: P.pos.x, z: P.pos.z }; this.state = 'hunt'; this.sawT = 0; this.repath(); G.audio.play('breathLow', { pos: G.behind(1.2), vol: 0.5 }); }

    if (this.state === 'check') return this.doCheck(dt);
    const spd = (this.state === 'hunt' ? this.speed : this.state === 'investigate' ? 2.6 : 2.0) * (1 - Math.min(0.3, this.catches * 0.06));
    // direct approach when it sees the player in the same open space; otherwise follow the node path
    let tx, tz;
    if (this.state === 'hunt') {
      const direct = sees && dist < 14; this.repathT = (this.repathT ?? 0) - dt; if (this.repathT <= 0) { this.target = sees || !this.lastSeen ? null : this.lastSeen; this.repath(); }
      if (direct && !this.wallBetween()) { tx = P.pos.x; tz = P.pos.z; } else { const n = this.node(this.pathNodes[this.pi] || this.pathNodes[this.pathNodes.length - 1]); tx = n.x; tz = n.z; if (Math.hypot(n.x - e.x, n.z - e.z) < 0.6 && this.pi < this.pathNodes.length - 1) this.pi++; if (this.pi >= this.pathNodes.length - 1 && Math.hypot(n.x - e.x, n.z - e.z) < 0.6) { if (this.lastSeen) { tx = this.lastSeen.x; tz = this.lastSeen.z; if (Math.hypot(tx - e.x, tz - e.z) < 2.2) { this.state = 'search'; this.sawT = 0; this.lastSeen = null; this.target = this.randomNode(); this.repath(); } } } }
    } else {
      const n = this.node(this.pathNodes[this.pi] || this.pathNodes[this.pathNodes.length - 1]); tx = n.x; tz = n.z;
      if (Math.hypot(n.x - e.x, n.z - e.z) < 0.6) { if (this.pi < this.pathNodes.length - 1) this.pi++; else { if (this.state === 'investigate') { this.state = 'search'; } this.target = this.randomNode(); this.repath(); } }
    }
    // doors: it opens closed doors in its way (a short delay gives the player time)
    const door = this.doorsAhead(tx, tz);
    if (door) { if (!door.locked) { this.doorWait += dt; if (this.doorWait > 1.1) { door.setOpen(1); G.audio.play('doorOpenLatch', { pos: door.center, vol: 0.7, ref: 2 }); this.doorWait = 0; } } this.animate(dt, false, 0); this.faceHead(dt); }
    else { this.doorWait = 0; const moved = this.moveToward(tx, tz, dt, spd); this.animate(dt, moved > 0, spd); }
    // fear follows closeness
    const fear = clamp(1.0 - dist / 22, 0.35, 0.95); G.setFear(fear);
    // voice lines while hunting
    this.lineT -= dt; if (this.lineT <= 0 && (this.state === 'hunt' || this.state === 'investigate')) { this.lineT = 7 + Math.random() * 5; this.say(); }
    // catch
    if (this.state === 'hunt' && dist < 1.25 && !P.hidden && !G.hiding && Math.abs(P.pos.y - e.y) < 1.2) this.catchPlayer();
  }
  faceHead() {}
  wallBetween() { const G = this.G, P = G.player, e = this.pos; return G.world.rayBlocked(V(e.x, e.y + 1.2, e.z), V(P.pos.x, P.pos.y + 1.2, P.pos.z), true); }
  randomNode() { const G = this.G; if (G.hiding && G.hiding.spot) { const used = G.model.hiding[G.hiding.id] || 1; if (Math.random() < Math.min(0.85, 0.3 + 0.2 * (used - 1))) { const sp = G.hiding.spot.group.getWorldPosition(new THREE.Vector3()), n = this.nearestNode(sp.x, sp.z); return { x: n.x, z: n.z }; } }
    if (Math.random() < 0.4) { const q = this.playerPos(), n = this.nearestNode(q.x, q.z); return { x: n.x, z: n.z }; } const ks = ['H', 'G1', 'G2', 'A1', 'A3', 'B1', 'B3', 'WC', 'CR', 'WM']; const n = this.node(ks[Math.floor(Math.random() * ks.length)]); return { x: n.x, z: n.z }; }

  // ---------- locker check ----------
  doCheck(dt) {
    const G = this.G, c = this.checking; this.checkT += dt; const e = this.pos;
    if (this.checkT < 4) { const moved = Math.hypot(c.sp.x - e.x, c.sp.z - e.z) > 1.1 ? this.moveToward(c.sp.x, c.sp.z, dt, 2.2) : 0; this.animate(dt, moved > 0, 2.2); if (!moved && this.checkT > 2.4 && !c.knocked) { c.knocked = true; G.audio.play('clang', { pos: c.sp, vol: 0.5, ref: 1.5, rate: 0.7 }); } return; }
    if (c.open) { c.spot.leave && (G.hiding = null); G.player.hidden = null; this.catchPlayer(true); }
    else { G.audio.play('whisperEcho', { pos: this.echo.group, vol: 0.5 }); this.state = 'search'; this.target = this.randomNode(); this.repath(); this.checking = null; }
  }

  // ---------- catching ----------
  async catchPlayer(fromLocker = false) {
    const G = this.G, P = G.player; if (this.state === 'catching') return; this.state = 'catching'; this.catches++; G.model.caught++; G.state.caught = (G.state.caught || 0) + 1;
    const first = !G.state.firstCatchDone; G.state.firstCatchDone = true; G.lockControls(true); G.setFear(1); const tk = G.token;
    try {
      if (G.hiding && G.hiding.spot) { const st = G.hiding.spot; P.hidden = null; G.hiding = null; G.hideInter = null; st.hidden = false; st.busy = false; st.door.rotation.y = -1.9; P.pos.set(st.group.position.x + 0.0, P.pos.y, st.group.position.z + 0.9); }
      // face: it fills the view
      const fl = P.flatForward, ep = V(P.pos.x + fl.x * 0.95, this.a.origin.y, P.pos.z + fl.z * 0.95); this.echo.place(ep.x, ep.y, ep.z, Math.atan2(-fl.x, -fl.z)); this.echo.group.visible = true; this.echo.lookAt = false; this.echo.rig.walk(false); this.echo.rig.gait = 0; this.echo.grab();
      const r = G.renderer.params; const dur = first ? 1.9 : 0.75;
      G.audio.play(first ? 'stinger' : 'stingerSoft', { vol: first ? 1 : 0.7, reverb: 0.2 }); if (first) { G.audio.play('screamMany', { vol: 0.8, reverb: 0.3 }); G.audio.play('screamLow', { vol: 0.8 }); }
      P.shake = 1; r.flash = first ? 1 : 0.6; r.tear = first ? 1 : 0.5; r.vhs = 1; const t0 = G.time; await G.wait(0.08); P.fov = 60; P.focus = 60; await P.lookAtPoint(this.echo.headPoint(0.0), 0.1);
      // the picture tears hard at first, then the face can be seen
      await G.wait(first ? 0.25 : 0.1); r.tear = first ? 0.22 : 0.15; r.vhs = 0.35; await G.wait(dur - 0.2); r.tear = 1; r.vhs = 1; G.ui.fade(1, 0.25); await G.wait(0.3);
      // withdraw, restore the player (where they stood, or a few meters back if the Echo is still close), nothing is lost
      r.flash = 0; r.tear = 0; r.vhs = 0; this.echo.lookAt = true; P.focus = null; P.fov = P.fovBase; this.echo.hide(); this.echo.letGo(); this.echo.setPose('reach', 0); this.echo.light.intensity = 0;
      const back = this.stepBackPoint(); if (back) { P.teleport(back.x, back.y, back.z, P.yaw); }
      const far = this.farNode(P.pos); this.echo.place(far.x, this.a.origin.y, far.z, 0); this.state = 'withdrawn'; this.withdrawT = 9 + this.catches * 2; this.target = null; this.checked = false;
      await G.wait(0.4); await G.ui.fade(0, 0.6); G.lockControls(false); P.shake = 0.1; G.setFear(0.6); G.audio.play('breathLow', { vol: 0.5, pos: G.behind(1.0) });
    } catch (e) { P.focus = null; this.echo.letGo(); G.lockControls(false); G.ui.fade(0, 0.2); this.state = 'withdrawn'; this.withdrawT = 6; throw e; }
  }
  stepBackPoint() {
    const P = this.G.player, e = this.pos; if (Math.hypot(P.pos.x - e.x, P.pos.z - e.z) > 9) return null; let best = null;
    for (let i = this.crumbs.length - 1; i >= 0; i--) { const c = this.crumbs[i]; const d = Math.hypot(c.x - e.x, c.z - e.z); if (d > 8 && Math.hypot(c.x - P.pos.x, c.z - P.pos.z) > 3) { best = c; break; } }
    return best || (this.crumbs[0] ? this.crumbs[0] : null);
  }
  farNode(p) { let b = null, bd = -1; for (const n of this.nodeList) { if (this.blockedNode(n.k)) continue; const d = Math.hypot(n.x - p.x, n.z - p.z); if (d > bd && d < 40) { bd = d; b = n; } } return b || this.nodeList[0]; }
  reenter() {
    const P = this.G.player; const far = this.farNode(P.pos); this.echo.place(far.x, this.a.origin.y, far.z, 0); this.echo.show(); this.echo.light.intensity = 1.5; this.state = 'hunt'; this.target = null; this.lastSeen = null; this.sawT = 0; this.repath(); this.G.audio.play('whisperEcho', { pos: this.echo.group, vol: 0.7 }); this.lineT = 2;
  }
  // thrown objects make noise; the Echo investigates
  throwHeld() {
    const G = this.G, P = G.player, t = G.held; if (!t) return; G.held = null; G.hands.gesture('R', 'push', 0.4);
    const eye = P.camera.position.clone(), dir = P.forward.clone(); const dist = G.world.rayDist(eye, dir, 11); const land = eye.clone().add(dir.multiplyScalar(Math.max(1.5, dist - 0.3))); land.y = Math.max(this.a.origin.y + 0.1, Math.min(land.y, eye.y));
    const m = t.mesh.clone(); m.visible = true; G.scene.add(m); m.position.copy(eye); const from = eye.clone(); let k = 0; const stop = G.addTicker((dt) => { k += dt / 0.55; const u = Math.min(1, k); m.position.lerpVectors(from, land, u); m.position.y += Math.sin(u * Math.PI) * 0.6; m.rotation.x += dt * 9; if (u >= 1) { stop(); G.audio.play('throwHit', { pos: land, vol: 1, ref: 2 }); G.scene.remove(m); this.hear(land, 1); } });
  }
}
