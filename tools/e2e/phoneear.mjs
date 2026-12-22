// Scene 5 -> 6: the three tapes heard, 10 s later a 4 s blackout (lamps, flashlight and screen dark), then the player faces a
// ringing phone standing on clear floor at their feet. Run from a few different standing points.
import { launch } from './lib.mjs';
const T = await launch({ url: 'http://localhost:5173/?debug&scene=5' }); const p = T.page;
await T.go(); await p.locator('#btnStart').click(); await T.until(() => G.prewarmed, 150);
const spot = process.argv[2] ? JSON.parse(process.argv[2]) : null;
await p.evaluate((spot) => { const a = G.world.areas.admin; if (spot) G.player.teleport(a.origin.x + spot[0], a.origin.y, a.origin.z + spot[1], spot[2] || 0); G.state.tapes.LOG1 = G.state.tapes.LOG2 = G.state.tapes.LOG3 = true; window.__t0 = performance.now(); window.__dark = null; window.__ev = [];
  const iv = setInterval(() => { const o = +getComputedStyle(G.ui.fadeEl).opacity; if (o > 0.95 && window.__dark === null) window.__dark = performance.now(); if (window.__dark && o < 0.05 && !window.__lit) window.__lit = performance.now(); if (window.__lit) clearInterval(iv); }, 50); }, spot);
T.check('scene 6 starts ~10 s after the third tape', await T.until(() => G.state.scene === 6, 20, 'scene 6'));
const t6 = await p.evaluate(() => (performance.now() - window.__t0) / 1000); console.log('  scene 6 after', t6.toFixed(1), 's');
T.check('the screen goes dark', await T.until(() => window.__dark, 3));
const mid = await p.evaluate(() => ({ fl: G.flashlight.forceOff, lamps: G.world.areas.admin.lamps.filter((l) => l.on).length }));
T.check('lamps and flashlight dead in the dark', mid.fl && mid.lamps === 0, JSON.stringify(mid));
T.check('light comes back', await T.until(() => window.__lit, 8)); await T.sleep(400);
const r = await p.evaluate(() => { const ph = G.world.areas.admin.props.floorPhone, P = G.player; const w = ph.mesh.getWorldPosition(new G.THREE.Vector3()); const d = Math.hypot(w.x - P.pos.x, w.z - P.pos.z); const f = P.flatForward; const dir = new G.THREE.Vector3(w.x - P.pos.x, 0, w.z - P.pos.z).normalize(); return { dark: (window.__lit - window.__dark) / 1000, ringing: ph.ringing, d: +d.toFixed(2), facing: +(f.x * dir.x + f.z * dir.z).toFixed(3), floor: +(w.y - P.pos.y).toFixed(3), pitch: +P.pitch.toFixed(2), fl: G.flashlight.forceOff, look: G.lookInter && G.lookInter.label && G.lookInter.label() }; });
console.log('  ', JSON.stringify(r));
T.check('dark for about 4 s', r.dark > 3.4 && r.dark < 5.0);
T.check('phone ringing at the feet, in front, on the floor', r.ringing && r.d > 0.45 && r.d < 1.4 && r.facing > 0.95 && Math.abs(r.floor) < 0.03);
await T.sleep(500); await T.shot('phonespawn' + (spot ? '_' + spot.join('_') : ''));
await p.evaluate(() => { const ph = G.world.areas.admin.props.floorPhone; const w = ph.mesh.getWorldPosition(new G.THREE.Vector3()); const P = G.player; const e = P.camera.getWorldPosition(new G.THREE.Vector3()); P.pitch = Math.atan2(w.y - e.y, Math.hypot(w.x - e.x, w.z - e.z)); });
await T.sleep(300); await p.keyboard.press("KeyE");
for (const n of "abcdefghij") { await T.sleep(110); await T.shot("phear_" + n); }
await p.evaluate(() => { G.player.pitch = 0; }); await T.sleep(600); await T.shot("phear_level");
await T.report(); await T.browser.close();
