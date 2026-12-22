// Light events inside Station 09. The lamps keep their own faint flicker all the time; on top of that, every 14–42 s
// (a different gap each time, never two similar gaps in a row) one of three events takes over every lamp in the station:
//   surge    – all lamps stutter hard for 1–2.5 s, the tubes buzz
//   blink    – everything goes fully dark for a moment (0.15–0.7 s), sometimes twice
//   blackout – fully dark for 3–4 s: relay clunk, the electrical hum dies, only the flashlight is left; then the tubes
//              strike back one by one
// The three are drawn from a shuffled bag, so they rotate and the same one never plays twice in a row.
// While dark, the ambient/fill light drops to a sliver: the room is barely visible without the flashlight.
// No events outdoors, in the car, in the elevator ride, in the child's room, in the scenes at the glass, or in the endings.
const DARK_AMB = 0.07; // fill light left during a blackout (fraction of the room's normal fill)

export class LightEvents {
  constructor(world) {
    this.w = world; this.mult = 1; this.amb = 1; this.cur = null; this.t = 0; this.bag = []; this.last = null;
    this.gap = 22; this.next = 18 + Math.random() * 10; this.lastGap = 0; this.block = 0; this.count = { surge: 0, blink: 0, blackout: 0 };
  }
  get G() { return this.w.G; }
  allowed() {
    const G = this.G, s = G.state.scene, w = this.w;
    if (!G.started || G.paused || (G.ui && (G.ui.paused || G.ui.cardsOpen)) || this.block > 0 || G.noLightEvents) return false;
    if (s < 3 || s === 4 || s === 13 || s === 15 || s === 16 || s >= 30) return false; // outside, the ride, the child's room, the glass, endings
    if (w.outdoors || G.player.seat) return false;
    const z = w.zone; if (z && (z.noLightEvents || /child|cabin|car/.test(z.name || ''))) return false;
    if (s === 3 && !G.state.power.guard) return false; // the lobby is dark until the breaker is up
    return true;
  }
  _pick() {
    if (!this.bag.length) { this.bag = ['surge', 'blink', 'blackout']; for (let i = 2; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [this.bag[i], this.bag[j]] = [this.bag[j], this.bag[i]]; } if (this.bag[0] === this.last) this.bag.push(this.bag.shift()); }
    return (this.last = this.bag.shift());
  }
  _gap() { let g; do g = 14 + Math.random() * 28; while (Math.abs(g - this.lastGap) < 7); this.lastGap = g; return g; }
  // lamps that are lit and near the player (for positional sounds)
  _near(n = 1) { const cp = this.G.player.camera.position; return this.w.lamps.filter((l) => l.on && !l.noEvents).sort((a, b) => a.pos.distanceToSquared(cp) - b.pos.distanceToSquared(cp)).slice(0, n); }
  start(kind) {
    const G = this.G, A = G.audio, near = this._near(3);
    if (!near.length) return false; // nothing lit around: nothing to go out
    this.cur = { kind, t: 0, near }; this.count[kind]++;
    if (kind === 'surge') { this.cur.dur = 1.0 + Math.random() * 1.5; for (const l of near) A.play('lampBuzz', { pos: l.pos, vol: 0.45, ref: 2, rand: 0.15 }); A.play('electric', { pos: near[0].pos, vol: 0.18, ref: 2, rand: 0.1 }); }
    else if (kind === 'blink') {
      const a = 0.15 + Math.random() * 0.55, two = Math.random() < 0.4;
      this.cur.offs = two ? [[0, a], [a + 0.12 + Math.random() * 0.2, a + 0.12 + Math.random() * 0.2 + 0.1 + Math.random() * 0.25]] : [[0, a]];
      this.cur.dur = this.cur.offs[this.cur.offs.length - 1][1] + 0.05; A.play('click', { pos: near[0].pos, vol: 0.35, ref: 2, rand: 0.1 });
    } else {
      this.cur.dur = 3 + Math.random(); this.cur.back = this.cur.dur; // fully dark for 3–4 s
      A.play('powerDown', { vol: 0.32, rand: 0.06, pos: near[0].pos, ref: 4 }); A.play('lightsOut', { vol: 0.55, pos: near[0].pos, ref: 3, rand: 0.08 });
      this._duck(0.18, 0.25);
    }
    return true;
  }
  _duck(v, tc) { const A = this.G.audio; if (A.bus && A.bus.amb && A.ctx) A.bus.amb.gain.setTargetAtTime(v, A.ctx.currentTime, tc); }
  stop() { if (this.cur && this.cur.kind === 'blackout') this._duck(1, 0.4); this.cur = null; this.mult = 1; this.amb = 1; }
  update(dt) {
    const ok = this.allowed(); this.since = this.cur ? 0 : (this.since ?? 99) + dt;
    if (!this.cur) {
      this.mult = 1; this.amb += (1 - this.amb) * Math.min(1, dt * 6);
      if (!ok) return;
      this.next -= dt; if (this.next > 0) return;
      const G = this.G; if (G.examining || G.ui.choiceOpen) { this.next = 2; return; } // not while reading or choosing
      if (G.scares && G.scares.since < 7) { this.next = 7 - G.scares.since; return; } // never right on top of a random sound
      if (!this.start(this._pick())) this.next = 4; else this.next = this._gap();
      if (!this.cur) return;
    }
    if (!ok) { this.stop(); return; }
    const c = this.cur; c.t += dt; let m = 1, a = 1;
    if (c.kind === 'surge') { const k = Math.sin(Math.min(1, c.t / c.dur) * Math.PI); m = Math.random() < 0.35 + 0.4 * k ? 0.04 + Math.random() * 0.2 : 1; a = 1 - 0.35 * k; }
    else if (c.kind === 'blink') { const off = c.offs.some(([s, e]) => c.t >= s && c.t < e); m = off ? 0 : 1; a = off ? DARK_AMB : 1; }
    else {
      if (c.t < c.dur) { m = 0; a = DARK_AMB + (c.t < 0.15 ? (1 - c.t / 0.15) * (1 - DARK_AMB) : 0); }
      else { // the tubes strike back: a few stutters, then steady
        const u = c.t - c.dur; m = u < 0.6 ? (Math.random() < 0.45 ? 0.9 : 0.05) : 1; a = DARK_AMB + (1 - DARK_AMB) * Math.min(1, u / 0.7);
        if (!c.struck) { c.struck = true; this._duck(1, 0.6); for (const l of c.near) this.G.audio.play('lampBuzz', { pos: l.pos, vol: 0.5, ref: 2, rand: 0.15 }); this.G.audio.play('switch', { pos: c.near[0].pos, vol: 0.25, ref: 3 }); }
        if (u > 0.9) { this.cur = null; this.mult = 1; this.amb = 1; return; }
      }
    }
    this.mult = m; this.amb = a;
    if (c.kind !== 'blackout' && c.t >= c.dur) { this.cur = null; this.mult = 1; this.amb = 1; }
  }
}
