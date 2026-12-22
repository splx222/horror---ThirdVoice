import { launch } from './lib.mjs';
const T = await launch({ url: 'http://localhost:5173/?scene=1' }); const p = T.page;
await T.go(); await p.locator('#btnStart').click(); await T.sleep(6500);
const r = await p.evaluate(() => {
  const a = G.world.areas.ground; const out = [];
  for (const it of a.inter) { if (!it.obj) continue; const lb = typeof it.label === 'function' ? it.label() : it.label; if (!/Взять|фонар|магнит|пропуск|фото/i.test(lb || '')) continue;
    const b = new G.THREE.Box3().setFromObject(it.obj); let vis = true; for (let q = it.obj; q; q = q.parent) if (q.visible === false) vis = false;
    out.push([lb, it.enabled, vis, b.min.toArray().map((v) => +v.toFixed(3)), b.max.toArray().map((v) => +v.toFixed(3))]); }
  return { out, cam: G.renderer.camera ? G.renderer.camera.position.toArray() : null, items: G.state.items };
});
console.log(JSON.stringify(r, null, 1));
await T.browser.close();
