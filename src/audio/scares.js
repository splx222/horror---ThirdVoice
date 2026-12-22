// Random scare sounds inside Station 09: every 30–70 s of station time (a different gap each time) one sound from the list below plays
// somewhere around the player – above the ceiling, behind a wall in the next room, close behind them, or down the corridor.
// All 22 are drawn from a shuffled bag (none repeats until all have played). Never during a voice line or a tape, never
// outdoors / in the car / the elevator ride / the child's room / at the glass / in the endings.
// If the player turns toward a sound that came from behind, the Echo's model counts it (lookedBehind).
//
// Each entry: key (synth name or a recording public/assets/audio/sfx/<key>.wav), where it is placed, volume, and optional
// (vol is measured: tools/e2e/scarevol.mjs sets each so it is heard ~7-10 dB under the player's own steps and doors),
// areas it belongs in. 'steps' is a short walk of footsteps; 'phoneOnce' rings once and is cut off.
const LIST = [
  { key: 'scareRat', where: 'near', vol: 1.24 },                       // a rat skitters across the floor and squeaks
  { key: 'scareRatSqueak', where: 'inwall', vol: 5.2 },              // rats squeaking inside the wall
  { key: 'pipeKnock', where: 'above', vol: 1.56 },                     // knocking on the pipes above the ceiling
  { key: 'scarePipeGroan', where: 'above', vol: 0.92 },                // a pipe groans and shudders, ends in a bang
  { key: 'scareDrip', where: 'near', vol: 0.42 },                     // water starts dripping into a metal bucket
  { key: 'scareTray', where: 'wall', vol: 0.7, areas: ['medical', 'hall', 'archive'] }, // a tray of instruments crashes to the floor
  { key: 'scareBottle', where: 'far', vol: 1.4 },                    // a glass bottle rolls across the floor and clinks
  { key: 'scareChairScrape', where: 'wall', vol: 1.64 },               // a chair scrapes across the floor in an empty room
  { key: 'scareTypewriter', where: 'wall', vol: 2.6, areas: ['admin', 'archive', 'ground'] }, // a few typewriter keys struck
  { key: 'scareFan', where: 'above', vol: 1.36 },                     // a ventilation fan spins up, rattles, winds down
  { key: 'scareBall', where: 'far', vol: 0.92 },                       // a child's rubber ball bouncing to a stop
  { key: 'scareDrag', where: 'wall', vol: 4.0 },                      // something heavy dragged across the floor
  { key: 'scareKnock3', where: 'wall', vol: 1.36 },                    // three slow knocks on a door
  { key: 'scareMetalDoor', where: 'far', vol: 0.92 },                  // a heavy metal door slams far away
  { key: 'scareRelay', where: 'far', vol: 0.8 },                     // a relay clunks, a machine hums up and dies
  { key: 'doorCreak', n: 3, where: 'behind', vol: 1.24 },              // a door slowly creaks open behind the player
  { key: 'bulbPop', where: 'far', vol: 1.16 },                         // a fluorescent tube pops somewhere down the hall
  { key: 'steps', where: 'wall', vol: 1.84 },                         // a few footsteps in the next room, then nothing
  { key: 'footRunExtra', where: 'far', vol: 1.46 },                    // someone running, far away
  { key: 'phoneOnce', where: 'wall', vol: 3.9 },                     // a phone rings once and is cut off
  { key: 'childGiggle', where: 'far', vol: 1.0, areas: ['medical', 'archive', 'hall'], need: true }, // a small child giggles down the hall
  { key: 'fallGlass', where: 'wall', vol: 1.3, need: true },          // a glass bottle shatters in the next room
];
// Loud jolts: rare, sudden and close (a few metres away: the next room, behind the player, the floor above). The first one
// comes 70–110 s into the station, then one every 100–170 s, never within 15 s of another scare sound, under the same rules
// as the quiet ones. Each entry lists recordings in order of preference: the first one that exists plays, so the new ones
// (docs/loud-sounds.md) take over as soon as their files are added.
const LOUD = [
  { keys: ['lockerBang', 'scareMetalDoor'], where: 'wall', vol: 2.6 },         // a metal locker door slammed with full force
  { keys: ['wallPound'], where: 'inwall', vol: 3.0 },                           // fists pounding on the other side of the wall
  { keys: ['ceilingCrash', 'fallBox_0', 'fallBox_1'], where: 'above', vol: 2.6 }, // something heavy crashes down on the floor above
  { keys: ['ventScream', 'screamHall_0', 'screamHall_1'], where: 'above', vol: 1.5 }, // a scream inside the ventilation ducts
  { keys: ['fireDoorSlam', 'doorSlam_0', 'doorSlam_1'], where: 'behind', vol: 2.4 }, // a heavy door slams right behind
  { keys: ['steamBurst'], where: 'above', vol: 2.2 },                           // an old pipe bursts: bang, then hissing steam
  { keys: ['tubeExplode', 'glassShatter'], where: 'near', vol: 1.8 },           // a fluorescent tube explodes close by
  { keys: ['trayCrash', 'fallMetal_0', 'fallMetal_1'], where: 'wall', vol: 2.4 }, // metal trays and instruments crash onto tile
  { keys: ['arcFlash', 'staticBurst'], where: 'wall', vol: 2.2 },               // an electrical short: crack of an arc, a bang, buzzing
  { keys: ['radioBlast', 'staticBurst'], where: 'wall', vol: 2.0 },             // a radio in the next room switches on at full blast
  { keys: ['glassSlam'], where: 'wall', vol: 2.6 },                             // a palm slams against a window pane
  { keys: ['shelfCollapse', 'booksTumble'], where: 'wall', vol: 2.4 },          // a metal shelf collapses, cans and boxes everywhere
  { keys: ['cableSnap'], where: 'far', vol: 2.6 },                              // elevator cables snap far away, a crash down the shaft
  { keys: ['womanShriek', 'screamHall_1'], where: 'wall', vol: 1.6 },           // a woman's short shriek in the next room, cut off
  { keys: ['cabinetShove', 'scareDrag'], where: 'wall', vol: 3.2 },             // a metal cabinet violently shoved across concrete
  { keys: ['sledgeBang', 'clang'], where: 'behind', vol: 2.6 },                 // one deafening bang on metal right behind the player
];
// the stand-in recordings, each measured to land ~6 dB above the player's own doors and steps (tools/e2e/loudvol.mjs)
const LOUD_VOL = { scareMetalDoor: 5.0, fallBox_0: 3.4, fallBox_1: 3.4, screamHall_0: 3.1, screamHall_1: 3.5, doorSlam_0: 3.35, doorSlam_1: 3.35, glassShatter: 4.2, fallMetal_0: 6.4, fallMetal_1: 6.4, staticBurst: 5.2, booksTumble: 3.6, scareDrag: 7.2, clang: 5.4 };
const STEP_SURF = { admin: 'concrete', medical: 'tile', archive: 'concrete', hall: 'concrete', ground: 'tile' };

export { LOUD };
export class RandomScares {
  constructor(G) { this.G = G; this.next = 20 + Math.random() * 10; this.lastGap = 0; this.since = 99; this.scene = -1; this.sceneT = 0; this.bag = []; this.watch = null; this.count = 0; this.log = []; this.nextLoud = 70 + Math.random() * 40; this.loudBag = []; this.loudCount = 0; G.addTicker((dt) => this.update(dt)); }
  // the clock runs only while the player is somewhere these sounds belong
  inStation() {
    const G = this.G, s = G.state.scene, w = G.world;
    if (!G.started || G.paused || (G.ui && (G.ui.paused || G.ui.cardsOpen)) || G.noScares) return false;
    if (s < 3 || s === 4 || s === 13 || s === 15 || s === 16 || s === 17 || s >= 30) return false; // 17: the chase has its own sound
    if (w.outdoors || G.player.seat) return false;
    const z = w.zone; if (z && /child|cabin|car/.test(z.name || '')) return false;
    return true;
  }
  // a due sound waits (the clock keeps running) until none of these hold
  allowed() {
    const G = this.G, w = G.world;
    if (!this.inStation() || (G.ui && G.ui.choiceOpen) || G.player.hidden) return false;
    if (this.sceneT < 15) return false; // a scene's own scripted moment comes first
    if ((G.echo && G.echo.group.visible) || (G.chase && G.chase.active)) return false; // never when the Echo is there
    if (G.audio.speaking > 0 || (G.itemsSys && G.itemsSys.playing) || G.examining) return false; // never over a voice line, a tape or reading
    if (w.ev && (w.ev.cur || w.ev.since < 8)) return false; // not during, or just after, a light event
    return true;
  }
  area() { const p = this.G.player.pos; for (const a of this.G.world.active) if (a.group.visible && Math.abs(p.y - a.origin.y) < 4) return a.name; return ''; }
  _gap() { let g; do g = 30 + Math.random() * 40; while (Math.abs(g - this.lastGap) < 9); this.lastGap = g; return g; } // 30–70 s, never two similar gaps in a row
  _pick(area) {
    for (let tries = 0; tries < 2; tries++) {
      if (!this.bag.length) { this.bag = LIST.slice(); for (let i = this.bag.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [this.bag[i], this.bag[j]] = [this.bag[j], this.bag[i]]; } }
      const i = this.bag.findIndex((e) => (!e.areas || e.areas.includes(area)) && (!e.need || this.G.audio.samples[e.key])); if (i >= 0) return this.bag.splice(i, 1)[0];
      this.bag = [];
    }
    return LIST[0];
  }
  // a point for the sound: 'above' the ceiling, 'wall' = in a neighbouring room (line of sight blocked), 'behind' the player, 'near', 'far'
  _place(where) {
    const G = this.G, P = G.player, e = P.camera.position, f = P.flatForward, V = e.clone();
    const dirAt = (ang, d, dy = 0) => { const c = Math.cos(ang), s = Math.sin(ang); return V.set(e.x + (f.x * c - f.z * s) * d, e.y + dy, e.z + (f.x * s + f.z * c) * d).clone(); };
    const walls = (p) => (G.audio.occluder ? G.audio.occluder(e, p) : G.world.rayBlocked(e, p) ? 1 : 0);
    const best = (n, gen, want) => { let fb = null; for (let k = 0; k < n; k++) { const p = gen(), w = walls(p); if (w === want) return p; if (!fb || Math.abs(w - want) < fb.d) fb = { p, d: Math.abs(w - want) }; } return fb.p; };
    if (where === 'above') return dirAt(Math.random() * 6.283, 1.5 + Math.random() * 4, 2.4 + Math.random() * 1.2);
    if (where === 'behind') return best(8, () => dirAt(Math.PI + (Math.random() - 0.5) * 0.9, 4 + Math.random() * 3, -0.6), 0);
    if (where === 'near') return best(8, () => dirAt(Math.random() * 6.283, 2.5 + Math.random() * 2.5, -1.4), 0);
    if (where === 'far') return best(12, () => dirAt(Math.random() * 6.283, 13 + Math.random() * 6, -0.5), 0); // down an open corridor if there is one
    if (where === 'inwall') return best(16, () => dirAt(Math.random() * 6.283, 2.6 + Math.random() * 1.2, -0.9), 1); // inside the nearest wall
    return best(16, () => dirAt(Math.random() * 6.283, 4.5 + Math.random() * 4, -0.4), 1); // 'wall': the next room, exactly one wall away
  }
  // the next loud jolt whose recording exists, from a shuffled bag; returns { entry, key } or null
  _pickLoud() {
    const A = this.G.audio, has = (e) => e.keys.find((k) => A.samples[k]);
    for (let tries = 0; tries < 2; tries++) {
      if (!this.loudBag.length) { this.loudBag = LOUD.slice(); for (let i = this.loudBag.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [this.loudBag[i], this.loudBag[j]] = [this.loudBag[j], this.loudBag[i]]; } }
      const i = this.loudBag.findIndex((e) => has(e)); if (i >= 0) { const e = this.loudBag.splice(i, 1)[0]; return { entry: e, key: has(e) }; }
      this.loudBag = [];
    }
    return null;
  }
  playLoud(pick) {
    const G = this.G, A = G.audio, { entry, key } = pick, pos = this._place(entry.where);
    this.loudCount++; this.log.push('LOUD:' + key); this.since = 0; this.sinceLoud = 0;
    A.play(key, { pos, vol: LOUD_VOL[key] ?? entry.vol, ref: entry.where === 'far' ? 5 : 3, rand: 0.04, reverb: entry.where === 'far' ? 0.5 : 0.32, ...(entry.where === 'inwall' ? { occlude: false, lp: 3600, reverb: 0.2 } : {}) });
    if (entry.where !== 'far') G.player.shake = Math.max(G.player.shake || 0, 0.12);
    if (entry.where === 'behind') this.watch = { pos, t: 0 };
  }
  async play(entry) {
    const G = this.G, A = G.audio, area = this.area(), pos = this._place(entry.where);
    this.count++; this.log.push(entry.key); this.since = 0;
    if (entry.key === 'steps' && A.samples.scareSteps) A.play('scareSteps', { pos, vol: entry.vol, ref: 2, rand: 0.05, reverb: 0.35 }); // the recording
    else if (entry.key === 'steps') { // a few footsteps crossing the next room, then silence (synthesized fallback)
      const surf = STEP_SURF[area] || 'concrete', dir = pos.clone().sub(G.player.camera.position).normalize(), side = { x: -dir.z, z: dir.x }, n = 3 + Math.floor(Math.random() * 3);
      for (let i = 0; i < n; i++) { A.play(`step_${surf}_${i % 4}`, { pos: pos.clone().set(pos.x + side.x * i * 0.7, pos.y - 1.0, pos.z + side.z * i * 0.7), vol: entry.vol, rand: 0.1, reverb: 0.35, ref: 2 }); await G.wait(0.55 + Math.random() * 0.12).catch(() => {}); }
    } else if (entry.key === 'phoneOnce') { const h = A.play('phoneRing', { pos, vol: entry.vol, ref: 2, reverb: 0.3 }); setTimeout(() => h && h.stop(0.03), 650 + Math.random() * 250); }
    else A.play(entry.n ? `${entry.key}_${Math.floor(Math.random() * entry.n)}` : entry.key, { pos, vol: entry.vol, ref: entry.where === 'far' ? 4 : 2, rand: 0.06, reverb: entry.where === 'far' ? 0.5 : 0.3, ...(entry.where === 'inwall' ? { occlude: false, lp: 4200, reverb: 0.15 } : {}) });
    if (entry.where === 'behind') this.watch = { pos, t: 0 };
  }
  update(dt) {
    const G = this.G;
    if (this.watch) { // did the player turn round toward it?
      const w = this.watch; w.t += dt; const d = w.pos.clone().sub(G.player.camera.position).setY(0).normalize();
      if (G.player.flatForward.dot(d) > 0.7) { G.model.lookedBehind = (G.model.lookedBehind || 0) + 1; this.watch = null; } else if (w.t > 2.5) this.watch = null;
    }
    this.since += dt; const sc = G.state.scene; if (sc !== this.scene) { this.scene = sc; this.sceneT = 0; } else this.sceneT += dt;
    this.sinceLoud = (this.sinceLoud ?? 99) + dt;
    if (!this.inStation()) return;
    this.nextLoud -= dt;
    if (this.nextLoud <= 0 && this.since > 15 && this.allowed()) { this.nextLoud = 100 + Math.random() * 70; const pk = this._pickLoud(); if (pk) { this.playLoud(pk); return; } }
    this.next -= dt; if (this.next > 0 || this.sinceLoud < 15 || !this.allowed()) return;
    this.next = this._gap();
    this.play(this._pick(this.area())).catch(() => {});
  }
}
