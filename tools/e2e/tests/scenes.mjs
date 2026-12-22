// Screenshot every scene a few seconds after it starts (brightness / readability review). node tests/scenes.mjs [3,7,9]
import { launch } from '../lib.mjs';
const list = process.argv[2] ? JSON.parse(process.argv[2]) : [1, 2, 3, 4, 5, 7, 9, 10, 11, 12, 13, 14, 15, 16, 17];
const T = await launch({ url: 'http://localhost:5173/?scene=' + list[0] }); const p = T.page;
await T.go(); await p.locator('#btnStart').click(); await T.sleep(6000);
for (const n of list) {
  if (n !== list[0]) { await p.evaluate((n) => { G.story.go(n); }, n); await T.sleep(7000); }
  const info = await p.evaluate(() => { const c = G.renderer; return { sc: G.state.scene, zone: G.world.zone && G.world.zone.name, calls: c.stats && c.stats.calls }; });
  // mean luminance of the frame
  const lum = await p.evaluate(() => new Promise((res) => requestAnimationFrame(() => { const cv = document.createElement('canvas'); cv.width = 160; cv.height = 90; const x = cv.getContext('2d'); x.drawImage(G.renderer.gl.domElement, 0, 0, 160, 90); const d = x.getImageData(0, 0, 160, 90).data; let s = 0; for (let i = 0; i < d.length; i += 4) s += 0.2126 * d[i] + 0.7152 * d[i + 1] + 0.0722 * d[i + 2]; res(+(s / (d.length / 4)).toFixed(1)); })));
  console.log('scene', n, JSON.stringify(info), 'lum', lum); await T.shot('scene-' + n);
}
await T.report();
