// Game core: owns every system, the main loop, save state, the Echo's model of the player, and the helper API used by scene scripts.
import * as THREE from 'three';
import { Renderer } from './engine/renderer.js';
import { Input } from './engine/input.js';
import { Player } from './engine/player.js';
import { Hands, Flashlight } from './engine/hands.js';
import { AudioEngine, VOICE, estDuration } from './audio/engine.js';
import { World } from './world/world.js';
import { Rain, Dust } from './world/effects.js';
import { UI } from './ui/ui.js';
import { tickClocks } from './world/props.js';
import { tickFigures } from './world/figures.js';

export const CANCEL = Symbol('cancel');
const SAVE_KEY = 'tv_save_v1';

const freshState = () => ({
  scene: 1, items: {}, fired: {}, power: { guard: false, d1: false, d2: false }, variants: {}, nameSpoken: 0, names: { N1: null, N2: null, N3: null },
  lookedEyes: false, ending: null, read: {}, tapes: {}, model: { runs: 0, noise: 0, idle: 0, flashOnTime: 0, lookedBehind: 0, hiding: {}, caught: 0 }, started: Date.now(), playtime: 0,
});

export class Game {
  constructor() {
    this.THREE = THREE; // for the test tools (tools/e2e)
    this.canvas = document.getElementById('view');
    this.time = 0; this.dt = 0.016; this.paused = false; this.started = false; this.token = 0; this.runId = 0; this.fear = 0; this.timeScale = 1;
    this.timers = []; this.frames = []; this.heldUse = 0; this.inputLocked = false; this.heartbeat = null;
    this.state = freshState(); this.model = this.state.model; this.debug = new URLSearchParams(location.search);
    this.scene = new THREE.Scene();
    this.renderer = new Renderer(this.canvas);
    this.audio = new AudioEngine();
    this.input = new Input(this.canvas);
    this.player = new Player(this);
    this.scene.add(this.player.camera);
    this.world = new World(this);
    this.audio.occluder = this.world.occluder;
    this.hands = new Hands(this);
    this.flashlight = new Flashlight(this);
    this.ui = new UI(this);
    this.rain = new Rain(this.scene); this.dust = new Dust(this.scene);
    this.examineLight = new THREE.PointLight(0xfff2dd, 0, 2.2, 1.2); this.player.camera.add(this.examineLight); this.examineLight.position.set(0.1, 0.1, 0.1);
    this.renderer.onResize = (a) => { this.player.camera.aspect = a; this.player.camera.updateProjectionMatrix(); };
    this.renderer.onResize(this.renderer.aspect);
    this.clock = new THREE.Clock(); this.current = null; this.lookInter = null;
    this.input.onLockChange = (l) => { if (!l && this.started && !this.ui.paused && !this.noPause && !this.ui.cardsOpen) this.pause(true); };
    this.dbgEl = document.getElementById('dbg'); this.fps = 60; this.fpsAcc = 0; this.fpsN = 0;
    if (this.debug.has('debug')) this.dbgEl.style.display = 'block';
    window.addEventListener('keydown', (e) => { if (e.code === 'Backquote') this.dbgEl.style.display = this.dbgEl.style.display === 'block' ? 'none' : 'block'; });
    document.getElementById('hud').style.display = 'none';
  }

  // ---------------- state ----------------
  has(id) { return !!this.state.items[id]; }
  give(id) { this.state.items[id] = true; }
  fired(k) { return !!this.state.fired[k]; }
  fire(k) { this.state.fired[k] = true; }
  save() { try { this.state.playtime += 0; localStorage.setItem(SAVE_KEY, JSON.stringify(this.state)); } catch (e) {} }
  hasSave() { try { return !!localStorage.getItem(SAVE_KEY); } catch (e) { return false; } }
  loadSave() { try { const s = JSON.parse(localStorage.getItem(SAVE_KEY)); if (s) { this.state = Object.assign(freshState(), s); this.model = this.state.model; return true; } } catch (e) {} return false; }
  newGame() { try { localStorage.removeItem(SAVE_KEY); } catch (e) {} this.state = freshState(); this.model = this.state.model; }
  rollVariants() { const v = this.state.variants; for (const k of ['guardFigure', 'wheelchair', 'door', 'stepsBehind', 'pipes', 'breath', 'phoneOrder', 'echoSpot', 'chaseRoute']) if (v[k] === undefined) v[k] = Math.floor(Math.random() * 3); }
  get nameSpoken() { return this.state.nameSpoken; }

  // persistent per-frame tickers (NOT cancelled on scene change); returns remover
  addTicker(fn) { (this.tickers ||= []).push(fn); return () => { const i = this.tickers.indexOf(fn); if (i >= 0) this.tickers.splice(i, 1); }; }

  // ---------------- async helpers (game-time, cancelled on scene change) ----------------
  sleep(ms) { return this.wait(ms / 1000); }
  wait(sec) { const tk = this.token; return new Promise((res, rej) => { this.timers.push({ t: sec, res, rej, tk }); }); }
  after(sec, fn) { const tk = this.token; this.timers.push({ t: sec, res: () => { if (tk === this.token) fn(); }, rej: () => {}, tk, soft: true }); }
  until(fn, timeout = 0) { const tk = this.token; return new Promise((res, rej) => { this.frames.push({ fn, res, rej, tk, t: 0, timeout, kind: 'until' }); }); }
  frame(fn) { const tk = this.token; const f = { fn, tk, kind: 'frame', dead: false }; this.frames.push(f); return () => { f.dead = true; }; }
  guard(p) { const tk = this.token; return p.then((v) => { if (tk !== this.token) throw CANCEL; return v; }); }
  bg(fn) { const tk = this.token; fn().catch((e) => { if (e !== CANCEL) console.error(e); }); return tk; }
  cancelScene() { this.token++; for (const t of this.timers) if (!t.soft) t.rej(CANCEL); this.timers = []; for (const f of this.frames) if (f.kind === 'until') f.rej(CANCEL); this.frames = []; }
  _tick(dt) {
    for (let i = this.timers.length - 1; i >= 0; i--) { const t = this.timers[i]; t.t -= dt; if (t.t <= 0) { this.timers.splice(i, 1); if (t.tk !== this.token) { t.rej(CANCEL); continue; } t.res(); } }
    for (let i = this.frames.length - 1; i >= 0; i--) {
      const f = this.frames[i];
      if (f.tk !== this.token) { this.frames.splice(i, 1); if (f.kind === 'until') f.rej(CANCEL); continue; }
      if (f.dead) { this.frames.splice(i, 1); continue; }
      if (f.kind === 'frame') { try { f.fn(dt); } catch (e) { console.error(e); f.dead = true; } }
      else { f.t += dt; let ok = false; try { ok = f.fn(); } catch (e) { console.error(e); } if (ok || (f.timeout && f.t >= f.timeout)) { this.frames.splice(i, 1); f.res(!!ok); } }
    }
  }

  // ---------------- speech / subtitles ----------------
  // say(id, {pos, fx, who, wait=true, after=0, inhuman, mouth (a figure's rig: its lips move)})
  async say(id, o = {}) {
    const line = VOICE.get(id); if (!line) { console.warn('no line', id); return; }
    if (this.itemsSys && this.itemsSys.extraPlaying) this.itemsSys.stopExtra(); // the story never talks over an optional tape
    const tk = this.token;
    const r = await this.audio.voice(id, { pos: o.pos, fx: o.fx, vol: o.vol, inhuman: o.inhuman, rate: o.rate, reverb: o.reverb, bed: o.bed, nobed: o.nobed, lp: o.lp, pan: o.pan, ref: o.ref, occlude: o.occlude });
    if (tk !== this.token) throw CANCEL;
    this.ui.subtitle(line.text, o.who ?? line.who, (r.duration + 0.5) * (o.subScale ?? 1));
    if (o.mouth) o.mouth.speak(r.done);
    if (o.wait === false) return r;
    await r.done; if (tk !== this.token) throw CANCEL;
    if (o.after) await this.wait(o.after);
    return r;
  }
  sub(text, who, sec = 3) { this.ui.subtitle(text, who, sec); }
  async caption(text, sec = 3) { this.ui.subtitle(text, null, sec); await this.wait(sec); }
  // position helpers for spatial sound
  rel(angleDeg, dist = 2, dy = 0) { // follows the player's head: angle 0 = ahead, 180 = behind, +90 = right
    const P = this.player, v = new THREE.Vector3();
    return () => { const a = P.yaw - THREE.MathUtils.degToRad(angleDeg); v.set(-Math.sin(a) * dist, 0, -Math.cos(a) * dist).add(P.camera.position); v.y += dy; return v; };
  }
  relFixed(angleDeg, dist = 2, dy = 0) { return this.rel(angleDeg, dist, dy)().clone(); }
  behind(dist = 0.7) { return this.rel(180, dist, 0.05); }

  // ---------------- screen ----------------
  fade(to, sec = 1) { return this.guard(this.ui.fade(to, sec)); }
  lockControls(v) { this.player.moveLocked = v; this.player.lookLocked = v; this.inputLocked = v; }
  lockMove(v) { this.player.moveLocked = v; }

  // ---------------- pause ----------------
  pause(v) {
    if (v === this.ui.paused) return; this.ui.showPause(v); this.paused = v;
    if (this.audio.ctx) { if (v) this.audio.ctx.suspend(); else this.audio.ctx.resume(); }
    if (v) this.input.unlock();
  }
  resume() { this.pause(false); this.input.lock(); }

  // ---------------- main loop ----------------
  start() { this.clock.start(); this._raf = requestAnimationFrame(() => this.loop()); }
  loop() {
    this._raf = requestAnimationFrame(() => this.loop());
    let dt = Math.min(this.clock.getDelta(), 0.05); this.dt = dt;
    this.fpsAcc += dt; this.fpsN++; if (this.fpsAcc > 0.5) { this.fps = this.fpsN / this.fpsAcc; this.fpsAcc = 0; this.fpsN = 0; if (this.dbgEl.style.display === 'block') this.updateDebug(); }
    if (this.started && !this.paused) this.update(dt * (this.timeScale || 1));
    this.input.endFrame(dt);
    this.renderer.render(this.scene, this.player.camera, this.time);
  }
  update(dt) {
    this.time += dt; this.state.playtime += dt;
    const P = this.player, inp = this.input;
    P.update(dt); this.hands.update(dt); this.flashlight.update(dt); this.world.update(dt);
    this.audio.update(dt, P.camera);
    // Echo's model of the player
    const m = this.model; if (P.running && P.moving) m.runs += dt; if (P.idle > 0) m.idle = Math.max(m.idle, P.idle);
    this.interact(dt);
    this._tick(dt); this.ui.tick(dt); tickClocks(this.state.playtime);
    this.updateFear(dt);
    { const rp = this.renderer.params; if (rp.flash > 0) rp.flash = Math.max(0, rp.flash - dt * 1.4); }
    const outdoor = this.world.rainTarget || 0; this.rain.update(dt, P.camera, outdoor);
    this.dust.update(dt, P.camera, this.flashlight.on && this.flashlight.spot.intensity > 4);
    this.tickers && this.tickers.forEach((f) => f(dt)); tickFigures(dt);
    if (inp.pressed('KeyF')) this.flashlight.toggle();
    if (inp.pressed('Tab')) this.reviewItems && this.reviewItems();
  }
  interact(dt) {
    const P = this.player, inp = this.input;
    if (this.inputLocked || this.actBusy || P.seat && !P.seatInteract || this.ui.blocking || this.examining) { this.ui.prompt(null); this.lookInter = null; return; }
    let it = null; if (!P.hidden || this.hideInter) it = this.world.pick(P.camera, 2.6);
    this.lookInter = it;
    if (this.hideInter && P.hidden) it = this.hideInter;
    if (it) {
      const lab = typeof it.label === 'function' ? it.label() : it.label; this.ui.prompt(lab ? `E — ${lab}` : null);
      if (inp.pressed('KeyE')) { this._holdTarget = it; this.heldUse = 0; if (it.onUse) it.onUse(it); }
      if (inp.down('KeyE') && this._holdTarget === it) { this.heldUse += dt; if (it.onHold) it.onHold(dt, this.heldUse); }
    } else this.ui.prompt(null);
    if (inp.released('KeyE') && this._holdTarget) { const t = this._holdTarget; this._holdTarget = null; if (t.onRelease) t.onRelease(this.heldUse); }
  }
  // fear 0..1 drives tremor, heartbeat, vignette
  updateFear(dt) {
    const target = this.fearTarget || 0; this.fear += (target - this.fear) * (1 - Math.exp(-dt * 0.8));
    const p = this.renderer.params; const hb = this.fear;
    p.pulse = hb > 0.25 ? (0.5 + 0.5 * Math.sin(this.time * (5 + hb * 5))) * hb : 0;
    this._hbT = (this._hbT || 0) - dt;
    if (hb > 0.3 && this._hbT <= 0 && this.audio.ctx) { this._hbT = 1.1 - hb * 0.55; this.audio.play('heartbeat', { vol: 0.25 + hb * 0.5, reverb: 0 }); }
  }
  setFear(v) { this.fearTarget = v; }
  updateDebug() {
    const P = this.player;
    this.dbgEl.textContent = `FPS ${this.fps.toFixed(0)}  scene ${this.state.scene}  area ${this.world.zone?.name ?? '-'}\npos ${P.pos.x.toFixed(1)} ${P.pos.y.toFixed(1)} ${P.pos.z.toFixed(1)}  yaw ${P.yaw.toFixed(2)}\nnames ${this.state.nameSpoken}  fear ${this.fear.toFixed(2)}  calls ${this.renderer.stats?.calls ?? 0} tris ${this.renderer.stats?.tris ?? 0}  tex ${this.renderer.stats?.tex ?? 0} geo ${this.renderer.stats?.geo ?? 0}`;
  }
}
