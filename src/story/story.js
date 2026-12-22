// Story runner: scene registry, fast-forward prep for debug jumps, shared helpers (hints, lightning, watchers).
import * as THREE from 'three';
import { CANCEL } from '../game.js';

export class Story {
  constructor(G) {
    this.G = G; this.scenes = {}; this.hintTimers = []; this.cur = -1; G.story = this; this.lightningT = 20 + Math.random() * 20; this.lightningOn = false;
    this.crashed = null; this.retries = {}; this.wd = { t: 0, key: '' };
    G.addTicker && G.addTicker((dt) => { try { this.watchdog(dt); } catch (e) { console.error('watchdog', e); } });
  }
  // the story must never wait forever: if the player is clearly past a point the current scene script is waiting for
  // (or that script crashed), move the story on. Each rule must hold for a few seconds before it acts.
  watchdog(dt) {
    const G = this.G; if (!G.started || G.paused || this.cur < 0) return;
    const sc = G.state.scene, P = G.player, busy = (G.itemsSys && G.itemsSys.playing) || G.examining || (G.ui && G.ui.choiceOpen);
    let act = null, key = '';
    if (this.crashed === sc && sc !== 4 && (this.retries[sc] || 0) < 2) { key = 'crash' + sc; act = () => { this.retries[sc] = (this.retries[sc] || 0) + 1; console.warn('scene', sc, 'crashed: restarting it'); this.go(sc); }; }
    // out of the elevator in the admin wing, but the ride scene never handed over
    else if (sc === 4 && Math.abs(P.pos.y + 30) < 3 && Math.hypot(P.pos.x - 13.6, P.pos.z + 39) > 2.6) { key = 'adm'; act = () => { G.fire('arrivedAdmin'); this.go(5); }; }
    // the third tape has been heard, but the phone never started
    else if (sc === 5 && G.state.tapes.LOG1 && G.state.tapes.LOG2 && G.state.tapes.LOG3 && !busy) { key = 'phone'; act = () => this.go(6); }
    // already down the stairs to the medical wing
    else if (sc === 6 && G.fired('phoneDone') && P.pos.x < -88 && P.pos.y < -33) { key = 'med'; act = () => { G.fire('arrivedMed'); this.go(7); }; }
    if (!act) { this.wd.t = 0; this.wd.key = ''; return; }
    if (this.wd.key !== key) { this.wd.key = key; this.wd.t = 0; }
    this.wd.t += dt; if (this.wd.t < (key === 'phone' ? 16 : 4)) return; // the scene's own script normally acts first
    this.wd.t = 0; this.wd.key = ''; act();
  }
  register(n, fn) { this.scenes[n] = fn; }

  async go(n) {
    this.G.player.focus = null;
    const G = this.G; G.cancelScene(); this.stopHints(); this.cur = n; G.state.scene = n; G.save();
    G.ui.closeReading(); G.examining = false;
    const fn = this.scenes[n];
    if (!fn) { console.warn('no scene', n); return; }
    this.crashed = null;
    try { await fn(G, this); } catch (e) { if (e !== CANCEL) { console.error('scene ' + n, e); if (G.state.scene === n) this.crashed = n; } }
  }

  // give the starting kit (used by debug jumps and new chapters)
  equip(kit = ['flashlight', 'recorder', 'pass', 'photo']) {
    const G = this.G;
    for (const k of kit) { if (!G.has(k)) G.give(k); }
    if (kit.includes('flashlight') && !G.flashlight.has) G.flashlight.give();
  }
  // the game was just started by “Continue”: nothing has put the player anywhere yet, so the scene has to (its triggers may already be saved as fired)
  get unplaced() { return this.G.player.pos.lengthSq() < 0.01; }
  // power flags for jumps
  prep(n) {
    const G = this.G, s = G.state;
    if (n >= 2) this.equip();
    if (n >= 4) s.power.guard = true;
    if (n >= 8) { s.fired.arrivedMed = s.fired.arrivedMed || false; }
    if (n >= 9) s.fired.exp34 = true;
    if (n >= 10) { s.power.d1 = true; s.power.d2 = true; s.fired.d1 = true; s.fired.d2 = true; s.fired.fuseIn = true; }
    if (n >= 11) s.items.archive_pass = true;
    G.rollVariants();
  }

  // ---- diegetic hints: when `cond()` is still false after `first` s, run `fn`, then again every `every` s ----
  hint(cond, fn, first = 45, every = 32) {
    const G = this.G; let t = 0, alive = true, next = first;
    const stop = G.addTicker((dt) => {
      if (!alive) return; if (cond()) { alive = false; return; }
      if (G.ui.blocking || G.examining) return;
      t += dt; if (t >= next) { t = 0; next = every; try { fn(); } catch (e) { console.error(e); } }
    });
    const h = () => { alive = false; stop(); }; this.hintTimers.push(h); return h;
  }
  stopHints() { for (const h of this.hintTimers) h(); this.hintTimers = []; }

  // lightning: instant flash on the post pass + thunder (outdoors/in car only)
  lightning(close = false) {
    const G = this.G, p = G.renderer.params; p.flash = Math.max(p.flash, 0.55); let t = 0;
    const stop = G.addTicker((dt) => { t += dt; p.flash = Math.max(0, p.flash - dt * 2.2); if (t > 0.6) { stop(); } });
    setTimeout(() => G.audio.play(close ? 'thunder' : 'thunderFar', { vol: close ? 0.8 : 0.55, reverb: 0.4 }), close ? 120 : 700 + Math.random() * 900);
  }
  startWeather() {
    if (this.weather) return; const G = this.G; this.weather = true;
    G.addTicker((dt) => {
      if (!G.started || G.paused || !G.world.rainTarget) return; this.lightningT -= dt;
      if (this.lightningT <= 0) { this.lightningT = 22 + Math.random() * 40; this.lightning(Math.random() < 0.25); }
    });
  }

  // a recurring "watch" that runs until stop(): fn(dt) each frame
  watch(fn) { const G = this.G; const tk = G.token; const stop = G.addTicker((dt) => { if (tk !== G.token) { stop(); return; } fn(dt, stop); }); return stop; }

  // gaze helpers
  looking(point, { cos = 0.9, dist = 30, los = true } = {}) { return this.G.player.sees(point, { cos, maxDist: dist, los }); }
  async holdGaze(point, sec, opts) { let t = 0; return this.G.until(() => { t = this.looking(point, opts) ? t + this.G.dt : Math.max(0, t - this.G.dt); return t >= sec; }); }
}
export const V = (x, y, z) => new THREE.Vector3(x, y, z);
