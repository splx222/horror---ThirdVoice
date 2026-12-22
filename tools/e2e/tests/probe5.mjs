import { launch } from '../lib.mjs';
const T = await launch({ url: 'http://localhost:5173/?scene=11' }); const p = T.page;
await T.go(); await p.locator('#btnStart').click(); await T.sleep(9000);
console.log(await p.evaluate(() => {
  const out = {}; for (const [n, a] of Object.entries(G.world.areas)) { let m = 0, vis = 0; const byParent = {}; a.group.traverse((o) => { if (o.isMesh) { m++; let q = o; while (q.parent && q.parent !== a.group) q = q.parent; const k = (q.userData.kind || q.name || q.type) ; byParent[k] = (byParent[k] || 0) + 1; } }); out[n] = { meshes: m, visible: a.group.visible, top: Object.entries(byParent).sort((x, y) => y[1] - x[1]).slice(0, 8) }; }
  return JSON.stringify(out, null, 1) + '\nstats ' + JSON.stringify(G.renderer.stats) + ' fps ' + G.fps;
}));
await T.browser.close();
