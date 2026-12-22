// Object scares: the station answers when the player comes close to certain things. Walk up to a vent grille and something
// scrabbles, whispers or screams far down the duct; pass a locker and it bangs from inside; a radiator knocks, a bed creaks
// as if someone just got up, a monitor bursts into static, a sink starts to drip, a covered mirror cracks.
//
// Every tagged piece of furniture (world/props.js, world/furnish.js: userData.scare) and every vent grille or gap in the
// ceiling (world/decor.js) is a spot; Area.collectSpots() turns them into world positions. A spot gets one chance each
// time the player comes near it (facing it, or right next to it) and plays at most once per playthrough. The sound
// comes from the object itself. Never more than one every 35 s, never right after another scare, never over a voice line
// or a tape, and only where the random scares are allowed (not outdoors, in the car, the child's room or the chase).
const V3 = (x, y, z) => ({ x, y, z });

// each kind: reach (m), chance per approach, and the sounds it can make: [key, volume, extra play options]
// volumes are for a source about 2 m away (ref 1.2): roughly a door being opened next to the player
const DUCT = { occlude: false, lp: 2300, reverb: 0.5 };          // heard through the grille, down a metal duct
const INSIDE = { occlude: false, lp: 3000, reverb: 0.12 };       // from inside a closed locker or cupboard
const KINDS = {
  vent:      { r: 2.7, p: 0.65, up: true, sounds: [['scareFan', 0.75, DUCT], ['scareRat', 1.0, DUCT], ['scareRatSqueak', 1.6, DUCT], ['whisperEcho', 0.9, DUCT], ['screamLow', 0.5, DUCT], ['scareDrag', 1.0, DUCT], ['scareKnock3', 0.6, DUCT], ['breathLow', 0.9, DUCT]] },
  ceiling:   { r: 2.6, p: 0.5, up: true, sounds: [['scareSteps', 0.7], ['scareDrag', 1.0], ['scareRat', 0.9], ['pipeKnock', 0.8], ['scareKnock3', 0.5]] },
  locker:    { r: 2.2, p: 0.5, loud: ['scareMetalDoor'], sounds: [['scareMetalDoor', 0.55, INSIDE], ['scareKnock3', 0.55, INSIDE], ['rattle', 0.9, INSIDE], ['breathLow', 0.8, INSIDE], ['cabinetCreak', 0.8]] },
  cupboard:  { r: 2.2, p: 0.45, sounds: [['cabinetCreak', 0.8], ['scareKnock3', 0.5, INSIDE], ['rattle', 0.8, INSIDE], ['breathLow', 0.75, INSIDE], ['bookFall_0', 0.7, INSIDE]] },
  cabinet:   { r: 2.2, p: 0.45, sounds: [['drawer', 0.9], ['rattle', 0.8], ['cabinetCreak', 0.8], ['fallMetal_0', 0.35]] },
  drawers:   { r: 2.2, p: 0.5, sounds: [['drawer', 0.9], ['bookFall_1', 0.6]] },
  medcab:    { r: 2.0, p: 0.55, sounds: [['scareTray', 0.45], ['scareBottle', 0.6], ['glassCrack', 0.8], ['rattle', 0.7]] },
  radiator:  { r: 2.2, p: 0.55, sounds: [['pipeKnock', 0.9], ['scarePipeGroan', 0.55], ['clangLow', 0.7], ['scareKnock3', 0.45]] },
  bed:       { r: 2.2, p: 0.5, sounds: [['bedCreak', 0.9], ['breathLow', 0.8, { lp: 2600 }], ['scareDrag', 0.6]] },
  wheelchair:{ r: 2.6, p: 0.6, sounds: [['wheelchair', 0.9], ['canRoll', 0.7]] },
  chair:     { r: 2.0, p: 0.35, sounds: [['scareChairScrape', 0.6]] },
  shelf:     { r: 2.2, p: 0.45, sounds: [['bookFall_0', 0.8], ['bookFall_2', 0.8], ['booksTumble', 0.55], ['fallBox_0', 0.5]] },
  boxes:     { r: 2.0, p: 0.4, sounds: [['fallBox_1', 0.55], ['scareRat', 0.9]] },
  speaker:   { r: 3.2, p: 0.6, up: true, elec: true, sounds: [['staticBurst', 0.6], ['whisperEcho', 0.9, { lp: 3400 }], ['voiceMurmur', 0.8, { lp: 3000 }], ['static', 0.6]] },
  crt:       { r: 2.4, p: 0.55, elec: true, sounds: [['staticBurst', 0.6], ['crtWhine', 0.8], ['static', 0.6]] },
  tv:        { r: 2.6, p: 0.6, elec: true, sounds: [['staticBurst', 0.65], ['static', 0.7]] },
  rack:      { r: 2.2, p: 0.45, elec: true, sounds: [['staticBurst', 0.5], ['click', 0.9], ['crtWhine', 0.7]] },
  generator: { r: 2.6, p: 0.5, elec: true, sounds: [['staticBurst', 0.6], ['clang', 0.4], ['sparkle', 0.8]] },
  reel:      { r: 2.4, p: 0.6, sounds: [['tapePlay', 0.8], ['whisperEcho', 0.8, { lp: 2800 }], ['tapeStop', 0.8]] },
  phone:     { r: 2.6, p: 0.55, sounds: [['phoneOnce', 0.55], ['phoneDead', 0.7], ['click', 0.8]] },
  mirror:    { r: 2.2, p: 0.55, sounds: [['glassCrack', 0.9], ['glassCrunch', 0.6]] },
  water:     { r: 2.2, p: 0.5, sounds: [['scareDrip', 0.75], ['scarePipeGroan', 0.45]] },
  bin:       { r: 2.0, p: 0.4, sounds: [['scareBottle', 0.55], ['canRoll', 0.7], ['scareRat', 0.9]] },
  typewriter:{ r: 2.2, p: 0.6, sounds: [['scareTypewriter', 0.75]] },
  cart:      { r: 2.2, p: 0.45, sounds: [['scareTray', 0.4], ['canRoll', 0.6], ['wheelchair', 0.6]] },
  ladder:    { r: 2.0, p: 0.4, sounds: [['metalCreak', 0.8], ['fallMetal_1', 0.3]] },
  toolbox:   { r: 1.8, p: 0.35, sounds: [['clang', 0.35], ['rattle', 0.7]] },
  cylinder:  { r: 2.0, p: 0.4, sounds: [['clangLow', 0.6], ['metalCreak', 0.7], ['scarePipeGroan', 0.4]] },
  iv:        { r: 2.0, p: 0.45, sounds: [['rattle', 0.7], ['metalCreak', 0.6]] },
  curtain:   { r: 2.2, p: 0.55, sounds: [['curtain', 0.9], ['breathLow', 0.7]] },
  vending:   { r: 2.2, p: 0.5, elec: true, sounds: [['canRoll', 0.7], ['clangLow', 0.55], ['staticBurst', 0.4]] },
  door:      { r: 2.2, p: 0.3, sounds: [['scareKnock3', 0.55, { lp: 2800 }], ['rattle', 0.8], ['doorLocked', 0.7]] }, // a closed door: knocks from the other side
};

export class ObjectScares {
  constructor(G) { G.addTicker((dt) => this.update(dt)); this.G = G; this.cool = 45; this.t = 0; this.count = 0; this.log = []; this.lastKind = ''; this.recent = []; this.force = false; }
  // the spots of the areas around the player (closed doors are added live: they change)
  _spots() {
    const G = this.G, out = [], p = G.player.pos;
    for (const a of G.world.active || []) {
      if (!a.group.visible || Math.abs(p.y - a.origin.y) > 6) continue;
      if (!a.spots) a.collectSpots();
      for (const s of a.spots) out.push(s);
      for (const d of a.doors || []) { if (d.amount > 0.05 || d.barricaded) continue; d._spot ||= { kind: 'door', pos: d.center, used: false }; out.push(d._spot); }
    }
    return out;
  }
  _pickSound(k) {
    const A = this.G.audio, has = (key) => { const k2 = key === 'phoneOnce' ? 'phoneRing' : key; return !!(A.samples[k2] || A.bufCache[k2] || (A._variantSample && A._variantSample(k2))); };
    const opts = k.sounds.filter(([key]) => has(key) && !this.recent.includes(key));
    const list = opts.length ? opts : k.sounds; return list[Math.floor(Math.random() * list.length)];
  }
  play(spot) {
    const G = this.G, A = G.audio, k = KINDS[spot.kind]; if (!k) return;
    const [key, vol, extra] = this._pickSound(k); spot.used = true; this.count++; this.cool = 35 + Math.random() * 25; this.lastKind = spot.kind;
    this.recent.push(key); if (this.recent.length > 4) this.recent.shift(); this.log.push(spot.kind + ':' + key);
    const pos = spot.pos.clone ? spot.pos.clone() : V3(spot.pos.x, spot.pos.y, spot.pos.z);
    if (key === 'phoneOnce') { const h = A.play('phoneRing', { pos, vol, ref: 1.2, reverb: 0.25 }); setTimeout(() => h && h.stop(0.03), 600 + Math.random() * 250); }
    else A.play(key, { pos, vol, ref: 1.2, rand: 0.06, reverb: 0.28, ...(extra || {}) });
    // the heart jumps (no gasp); the loud ones shake the view a little; electrical things make the nearest lamp stutter
    G.fear = Math.min(1, (G.fear || 0) + 0.25);
    if ((k.loud || []).includes(key) || /Metal|clang/.test(key)) G.player.shake = Math.max(G.player.shake || 0, 0.1);
    if (k.elec) { let best = null, bd = 64; for (const a of G.world.active || []) for (const l of a.lamps || []) { const d = l.pos.distanceToSquared(pos); if (d < bd && l.on) { bd = d; best = l; } } if (best && best.mode !== 'dying') best.stutter = 0.7 + Math.random() * 0.5; }
    // the random sounds and the room scares wait their turn after this one
    const S = G.scares; if (S) { S.since = 0; S.next = Math.max(S.next, 14); }
    if (G.roomScares) G.roomScares.since = 0;
  }
  update(dt) {
    const G = this.G; this.cool -= dt; this.t -= dt; if (this.t > 0) return; this.t = 0.2;
    const S = G.scares; if (!S || G.noScares) return;
    // can one play now? (if not, approaching a spot does not use up its chance)
    const ready = this.force || (this.cool <= 0 && S.allowed() && S.since >= 10 && (S.sinceLoud ?? 99) >= 15);
    const P = G.player, e = P.camera.position, f = P.forward || P.flatForward, spots = this._spots();
    let pick = null, pd = 1e9;
    for (const s of spots) {
      if (s.used) continue; const k = KINDS[s.kind]; if (!k) continue;
      const dx = s.pos.x - P.pos.x, dz = s.pos.z - P.pos.z, dh = Math.hypot(dx, dz), dy = s.pos.y - P.pos.y;
      if (dh > 7 || dy < -1.2 || dy > (k.up ? 3.6 : 2.4)) { if (dh > 7) s.armed = true; continue; } // far away: a fresh chance next time
      if (!ready || dh > k.r || s.armed === false) continue;
      const vx = s.pos.x - e.x, vy = s.pos.y - e.y, vz = s.pos.z - e.z, vl = Math.hypot(vx, vy, vz) || 1, facing = (vx * f.x + vy * f.y + vz * f.z) / vl;
      if (facing < 0.35 && dh > 1.4) continue;                       // it answers when looked at, or when the player is right beside it
      s.armed = false;                                                // one chance per approach
      if (!this.force && (Math.random() > k.p || s.kind === this.lastKind)) continue;
      if (dh < pd) { pd = dh; pick = s; }
    }
    if (pick) this.play(pick);
  }
}
export { KINDS as OBJECT_SCARE_KINDS };
