import { launch } from './lib.mjs';
const tag = process.argv[2] || 'before', sc = +(process.argv[3] || 5);
const T = await launch({ url: `http://localhost:5173/?debug&scene=${sc}` }); const p = T.page;
await T.go(); await p.locator('#btnStart').click(); await T.until(() => G.prewarmed, 150);
const n = await p.evaluate(() => { const a = G.world.active.find((x) => x.layout && x.group.visible); window.__links = a.layout.links.filter((L) => L.kind !== 'open' && L.kind !== 'glass' && L.frame !== false && L.doorObj && !L.doorObj.removed); window.__a = a; return window.__links.length; });
for (let i = 0; i < Math.min(3, n); i++) {
  const ok = await p.evaluate(async (i) => { const L = window.__links[i], a = window.__a, g = L.g, d = L.doorObj; d.setOpen(1, { fast: true, silent: true }); await G.wait(0.6);
    const fx = g.fixed, along = g.along; // stand in front of the opening, off to one side, looking at the jamb and head
    for (const side of [1, -1]) { const nrm = g.dir * side; const s = L.lo - 0.5, nn = fx + nrm * 1.1; const x = (along === 'x' ? s : nn) + a.origin.x, z = (along === 'x' ? nn : s) + a.origin.z, y = a.origin.y + L.y0;
      const c = new G.THREE.Vector3(x, y, z); G.world.resolve(c, 0.3, 1.6); if (c.distanceTo(new G.THREE.Vector3(x, y, z)) > 0.02) continue; if (G.world.groundAt(x, z, y + 0.5) === null) continue;
      const P = G.player; P.teleport(x, y, z); const tx = (along === 'x' ? L.lo + 0.1 : fx) + a.origin.x, tz = (along === 'x' ? fx : L.lo + 0.1) + a.origin.z; P.yaw = Math.atan2(-(tx - x), -(tz - z)); P.pitch = 0.25; G.flashlight.has = true; G.flashlight.on = true; return true; }
    return false; }, i);
  if (!ok) continue; await T.sleep(900); await T.shot(`frame_${tag}_${sc}_${i}`);
}
await T.browser.close();
