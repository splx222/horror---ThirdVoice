// Optional tapes: recordings of the station's staff (and of things that are not staff) that the story does not need.
// Each playthrough lays a different selection of them in different rooms (chosen once, kept in the save): always on a
// furniture top in plain view, flat, with room around it. Taken and played like the story tapes (E puts it in the
// recorder); a story voice line or a story tape stops one that is playing.
import * as THREE from 'three';
import { TAPES, EXTRA_TAPES } from '../data/documents.js';
import { roomSpots } from '../world/surfaces.js';
import { VOICE } from '../audio/engine.js';
import * as P from '../world/props.js';

const rng = (s) => () => ((s = (s * 16807) % 2147483647) / 2147483647);
const hash = (str) => { let h = 2166136261; for (let i = 0; i < str.length; i++) h = Math.imul(h ^ str.charCodeAt(i), 16777619); return (h >>> 0) % 2147483646 + 1; };
const QUOTA = { ground: 2, admin: 4, medical: 4, archive: 4, hall: 2 };
// rooms that stay empty of them: story stages and places the player only passes through
const NO_ROOM = /stair|elev|lift|chamber|control|glass|shaft|cabin/i;

export class ExtraTapes {
  constructor(G) { this.G = G; this.placed = {}; }
  get plan() {
    const s = this.G.state; if (s.xtapes && s.xtapes.v === 1) return s.xtapes;
    const seed = 1 + Math.floor(Math.random() * 2e9), r = rng(seed), keys = Object.keys(EXTRA_TAPES).sort(() => r() - 0.5), by = {}, used = new Set();
    for (const ar of Object.keys(QUOTA)) { by[ar] = []; for (const k of keys) { if (by[ar].length >= QUOTA[ar]) break; if (!used.has(k) && EXTRA_TAPES[k].areas.includes(ar)) { used.add(k); by[ar].push(k); } } }
    return (s.xtapes = { v: 1, seed, by });
  }
  rooms(a) {
    if (a.layout) return a.layout.R.filter((r) => r.kind !== 'corridor' && !r.stairs && !NO_ROOM.test(r.id) && (r.x1 - r.x0) * (r.z1 - r.z0) > 5).map((r) => ({ id: r.id, box: { x0: r.x0 + a.origin.x, x1: r.x1 + a.origin.x, z0: r.z0 + a.origin.z, z1: r.z1 + a.origin.z }, floorY: a.origin.y + r.y }));
    return a.zones.filter((z) => z.name === 'lobby' || z.name === 'electric').map((z) => ({ id: z.name, box: { x0: z.min.x, x1: z.max.x, z0: z.min.z, z1: z.max.z }, floorY: a.origin.y }));
  }
  // generator (run inside the area build): lays this area's tapes
  *place(a) {
    const G = this.G, keys = (this.plan.by[a.name] || []).filter((k) => !(G.state.tapes && G.state.tapes[k]) && !(G.state.items && G.state.items[k])); if (!keys.length) return;
    const r = rng(hash(this.plan.seed + '|' + a.name)), rooms = this.rooms(a).sort(() => r() - 0.5);
    const W = G.world, saved = [W.cols, W.floors, W.ramps], mine = () => { W.cols = a.cols; W.floors = a.floors; W.ramps = a.ramps; }, back = () => { [W.cols, W.floors, W.ramps] = saved; };
    mine(); // the area may not be shown yet: test against its own colliders and floors
    try {
      for (const key of keys) {
        let done = false;
        while (rooms.length && !done) {
          const room = rooms.shift(), spots = []; const gen = roomSpots(G.world, a.group, room.box, room.floorY, { hmin: 0.45, hmax: 1.45, minFree: 2, inset: 0.12, need: 0.45, foot: 0.07 }, spots);
          for (;;) { const st = gen.next(); if (st.done) break; back(); yield; mine(); }
          if (!spots.length) continue;
          const s = spots[Math.floor(r() * spots.length)], sp = s.sp, yaw = Math.atan2(s.e.n[0], s.e.n[1]) + (r() - 0.5) * 0.9;
          const mesh = G.itemsSys.makeMesh(G.itemsSys.defOf(key)); P.restOn(a.group, mesh, sp.x - a.origin.x, sp.y - a.origin.y, sp.z - a.origin.z, yaw);
          const it = G.itemsSys.pickup(a, key, mesh, { examine: true, hitbox: [0.16, 0.08, 0.12, 0, 0.02, 0] }); it.extra = true;
          this.placed[key] = { area: a.name, room: room.id, pos: new THREE.Vector3(sp.x, sp.y, sp.z), it, mesh }; done = true;
        }
      }
    } finally { back(); }
  }
}

// ---------- playback (called by Items.playTape for a tape marked extra) ----------
export async function playExtra(items, key) {
  const G = items.G, tape = TAPES[key]; const seq = tape.seq || tape.lines;
  items.playing = true; items.extraPlaying = key; items._xStop = false; let cancel; items._xCancel = new Promise((r) => { cancel = r; }); items._xRes = cancel;
  const rec = P.recorderMesh(); rec.userData.stow = true; G.hands.hold('L', rec, [0, -0.05, -0.055], [0, 0, Math.PI]); G.hands.pose('L', 'tape'); const recP = G.hands.chest;
  if (!G.player.seat) G.hands.peekFor('L', 'tapePeek', 1.7); // the recorder comes up for the cassette and PLAY, then goes down
  rec.traverse((m) => { if (m.isMesh) m.castShadow = false; });
  const race = (p) => Promise.race([p, items._xCancel]);
  const run = async (s) => {
    if (items._xStop) return;
    if (typeof s === 'string' || s.line || s.pick) {
      const id = s.pick ? ((G.model && G.model.runs > 25) ? s.a : s.b) : (s.line || s); const line = VOICE.get(id) || {};
      const r = await G.audio.voice(id, { pos: s.behind ? G.behind(0.55) : recP, fx: s.fx ?? tape.fx ?? 'tape', ref: 0.5, rate: s.rate, reverb: s.behind ? 0.2 : undefined });
      if (items._xStop) { if (r.handle) r.handle.stop(0.1); return; }
      items._xH = r.handle; G.ui.subtitle(line.text || '', s.who ?? line.who, r.duration + 0.5); await race(r.done); items._xH = null;
      if (s.behind) { G.scares && (G.scares.watch = { pos: G.behind(0.55)().clone(), t: 0 }); }
      await race(G.wait(0.7));
    } else if (s.wait) await race(G.wait(s.wait));
    else if (s.sfx) { const pos = s.where === 'rec' ? recP : G.scares ? G.scares._place(s.where) : recP; G.audio.play(s.sfx, { pos, vol: s.vol ?? 1, ref: 2, ...(s.where === 'rec' ? { lp: 3200 } : {}), ...(s.where === 'inwall' ? { occlude: false, lp: 4200, reverb: 0.15 } : {}) }); await race(G.wait(1.2)); }
    else if (s.steps) { // the player's own footsteps, played back from the tape (running ones if they run a lot)
      const surf = G.world.surfaceAt(G.player.pos.x, G.player.pos.z) || 'concrete', runs = G.model && G.model.runs > 25;
      for (let i = 0; i < s.steps && !items._xStop; i++) { G.audio.play(`step_${surf}_${i % 4}`, { pos: recP, vol: runs ? 0.9 : 0.7, lp: 3000, rand: 0.08, ref: 0.5 }); await race(G.wait(runs ? 0.31 : 0.52)); }
    }
  };
  let motor = null;
  try {
    G.audio.play('cassetteInsert', { vol: 0.5 }); await race(G.wait(0.7)); G.audio.play('tapePlay', { vol: 0.5 }); rec.userData.led.material.color.set(0xff2200);
    motor = G.audio.play('tapeMotor', { loop: true, vol: 0.5, pos: recP, ref: 0.5 });
    if (tape.cap) { G.sub(tape.cap, null, 3.2); await race(G.wait(3.0)); } else await race(G.wait(1.2));
    for (const s of seq) { if (items._xStop) break; await run(s); }
  } catch (e) { if (e && e.message) console.warn(e); } finally {
    if (motor) motor.stop(0.15); G.audio.play('tapeStop', { vol: 0.5 }); rec.userData.led.material.color.set(0x331100);
    await G.wait(0.4).catch(() => {}); G.hands.release('L'); G.hands.pose('L', 'rest');
    const stopped = items._xStop; G.state.tapes[key] = true; items.playing = false; items.extraPlaying = null; items._xH = null; G.save && G.save();
    if (!stopped && tape.post) { (async () => { for (const s of tape.post) { if (items.playing) break; if (s.wait) await G.wait(s.wait).catch(() => {}); else if (s.sfx) { const pos = G.scares ? G.scares._place(s.where) : G.player.camera.position.clone(); G.audio.play(s.sfx, { pos, vol: s.vol ?? 1, ref: 2, ...(s.where === 'inwall' ? { occlude: false, lp: 4200, reverb: 0.15 } : {}) }); if (G.scares) G.scares.since = 0; } } })(); }
  }
}
export function stopExtra(items) { if (!items.extraPlaying) return; items._xStop = true; if (items._xH) { try { items._xH.stop(0.12); } catch (e) {} } if (items._xRes) items._xRes(); }
