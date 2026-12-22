import { launch } from './lib.mjs';
const T = await launch(); const p = T.page;
await T.go('http://localhost:5173/?debug&scene=5'); await p.locator('#btnStart').click(); await T.sleep(7000);
const r = await p.evaluate(async () => {
  const out = []; const R = G.renderer.renderer || G.renderer.r || G.renderer.gl;
  for (const n of ['medical', 'archive', 'child', 'hall']) {
    const t0 = performance.now(); G.world.ensure(n); const t1 = performance.now();
    const a = G.world.areas[n]; a.group.visible = true; const progs0 = R.info.programs.length;
    const t2 = performance.now(); R.compile(G.scene, G.player.camera); const t3 = performance.now(); a.group.visible = false;
    out.push(`${n}: build ${(t1 - t0).toFixed(0)} ms, compile ${(t3 - t2).toFixed(0)} ms, new programs ${R.info.programs.length - progs0}`);
  }
  return out.join('\n') + '\nrenderer keys: ' + Object.keys(G.renderer).join(',');
});
console.log(r); await T.browser.close();
