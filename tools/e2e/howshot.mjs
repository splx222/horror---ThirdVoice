import { launch } from './lib.mjs';
for (const [w, h] of [[1280, 720], [1920, 1080]]) { const T = await launch(); const p = T.page; await p.setViewportSize({ width: w, height: h });
  await p.goto('http://localhost:5173/'); await p.waitForFunction(() => window.G); await p.locator('#btnStart').click(); await T.sleep(7000);
  await p.screenshot({ path: `shots/howto-${w}.png` }); }
process.exit(0);
