// Draw calls and triangles at given spots (same args as lookat.mjs), plus a 3 s frame-time sample per spot.
import { launch } from './lib.mjs';
const list = JSON.parse(process.argv[2]);
const T = await launch({ url: 'http://localhost:5173/?scene=1' + (process.env.Q || '') }); const p = T.page;
await T.go(); await p.locator('#btnStart').click(); await T.sleep(4000);
await p.evaluate(() => { G.story.go = () => {}; G.token++; G.lockControls(false); G.player.setSeat(null); G.ui.fadeInstant(0); });
for (const [name, area, x, y, z, dist = 0.1, yawDeg = 0, pitchDeg = 0, bright = 0, local = 1] of list) {
  const r = await p.evaluate(async ({ area, x, y, z, yawDeg, pitchDeg, local }) => {
    const W = G.world; for (const a of [...W.active]) W.hide(a.name); W.ensure(area); W.show(area);
    if (local) { const o = W.areas[area].origin; x += o.x; y += o.y; z += o.z; }
    const P = G.player; P.teleport(x, y - 1.55, z, yawDeg * Math.PI / 180); P.pos.y = y - 1.55; P.pitch = pitchDeg * Math.PI / 180; P.moveLocked = true; P.lookLocked = true;
    await new Promise((r) => setTimeout(r, 800)); const info = G.renderer.gl.info; info.autoReset = false; const t = []; let last = performance.now();
    await new Promise((res) => { let n = 0; const f = () => { const now = performance.now(); t.push(now - last); last = now; if (++n < 120) requestAnimationFrame(f); else res(); }; info.reset(); requestAnimationFrame(f); });
    const calls = Math.round(info.render.calls / 120), tris = Math.round(info.render.triangles / 120); info.autoReset = true; t.sort((a, b) => a - b);
    return { calls, tris, med: t[60].toFixed(1), p95: t[114].toFixed(1) };
  }, { area, x, y, z, yawDeg, pitchDeg, local });
  console.log(name.padEnd(10), JSON.stringify(r));
}
await T.browser.close();
