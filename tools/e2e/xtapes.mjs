// Optional tapes: each placed tape lies flat on a drawn furniture top, nothing on top of it, reachable; one is shown close
// up; one is played (subtitle shows) and then stopped by a story line.
import { launch } from './lib.mjs';
const T = await launch({ url: 'http://localhost:5173/?debug&scene=5' }); const p = T.page;
await T.go(); await p.locator('#btnStart').click();
T.check('prewarmed', await T.until(() => G.prewarmed, 150, 'prewarm'));
const res = await p.evaluate(async () => {
  const THREE = G.THREE, out = [], ray = new THREE.Raycaster(), B = new THREE.Box3(), C = new THREE.Vector3();
  for (const [key, pl] of Object.entries(G.extras.placed)) {
    const a = G.world.areas[pl.area]; a.group.updateMatrixWorld(true); B.setFromObject(pl.mesh); B.getCenter(C);
    const meshes = []; a.group.traverse((m) => { if (m.isMesh && m.visible) meshes.push(m); });
    const isTape = (o) => { for (let q = o; q; q = q.parent) if (q === pl.mesh) return true; return false; };
    let bad = [];
    for (const [dx, dz] of [[0, 0], [0.038, 0.022], [-0.038, -0.022], [0.038, -0.022], [-0.038, 0.022]]) {
      const o = new THREE.Vector3(dx, 0, dz).applyQuaternion(pl.mesh.getWorldQuaternion(new THREE.Quaternion())); ray.set(new THREE.Vector3(C.x + o.x, B.max.y + 0.6, C.z + o.z), new THREE.Vector3(0, -1, 0)); const hs = ray.intersectObjects(meshes, false);
      if (!hs.length) { bad.push('nohit'); continue; }
      if (!isTape(hs[0].object)) bad.push(`covered by ${hs[0].object.name || hs[0].object.type} at ${(hs[0].point.y - B.max.y).toFixed(3)}`);
      const under = hs.find((h) => !isTape(h.object)); if (dx === 0 && under && Math.abs(under.point.y - B.min.y) > 0.012) bad.push(`gap ${(B.min.y - under.point.y).toFixed(3)}`);
    }
    out.push({ key, area: pl.area, room: pl.room, y: +(B.min.y - a.origin.y).toFixed(2), size: [B.max.x - B.min.x, B.max.y - B.min.y, B.max.z - B.min.z].map((v) => +v.toFixed(3)), bad: bad.join('; '), extra: !!pl.it.extra });
  }
  return { plan: G.state.xtapes.by, out };
});
console.log('plan', JSON.stringify(res.plan));
for (const r of res.out) { console.log(`  ${r.key.padEnd(4)} ${r.area.padEnd(8)} ${String(r.room).padEnd(10)} h=${r.y} size=${r.size} ${r.bad || 'OK'}`); }
T.check('tapes placed (>= 10)', res.out.length >= 10);
T.check('every tape lies clear on a surface', res.out.every((r) => !r.bad));
// close-up of an admin tape
const k = res.out.find((r) => r.area === 'admin');
if (k) {
  await p.evaluate((key) => { const pl = G.extras.placed[key], P = G.player, t = pl.pos; let best = null; for (let i = 0; i < 16; i++) { const an = i / 16 * 6.283, x = t.x + Math.sin(an) * 0.95, z = t.z + Math.cos(an) * 0.95; const g = G.world.groundAt(x, z, t.y + 0.5); if (g === null || Math.abs(g - (t.y - 0.8)) > 0.8) continue; const c = new G.THREE.Vector3(x, g, z); G.world.resolve(c, 0.3, 1.6); if (c.distanceTo(new G.THREE.Vector3(x, g, z)) > 0.02) continue; if (G.world.rayBlocked(new G.THREE.Vector3(x, g + 1.5, z), new G.THREE.Vector3(t.x, t.y + 0.05, t.z))) continue; best = c; break; } if (!best) return; P.teleport(best.x, best.y, best.z); window.__aim = () => { const e = P.camera.position; P.yaw = Math.atan2(-(t.x - e.x), -(t.z - e.z)); P.pitch = Math.atan2(t.y + 0.01 - e.y, Math.hypot(t.x - e.x, t.z - e.z)); }; }, k.key);
  for (let i = 0; i < 6; i++) { await p.evaluate(() => window.__aim && window.__aim()); await T.sleep(200); } await T.shot('xtape_closeup');
  const lab = await p.evaluate(() => { const it = G.lookInter; return it ? (typeof it.label === 'function' ? it.label() : it.label) : null; });
  console.log('  aimed prompt:', lab);
  T.check('aiming at the tape offers to take it', /кассет/i.test(lab || ''));
  // play it (as E in the examine view does) and stop it with a story line
  const play = await p.evaluate(async (key) => { G.give(key); G.itemsSys.playTape(key); await G.wait(4.5); const s1 = G.itemsSys.extraPlaying, sub = G.ui.subs.innerText; G.say('FRAG_01', { wait: false }); await G.wait(1.2); return { s1, sub, after: G.itemsSys.extraPlaying, playing: G.itemsSys.playing }; }, k.key);
  console.log('  play:', JSON.stringify(play));
  T.check('extra tape plays', play.s1 === k.key);
  T.check('a story line stops it', !play.after);
}
await T.report(); await T.browser.close();
