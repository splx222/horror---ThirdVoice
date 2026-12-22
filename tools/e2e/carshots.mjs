// Screenshots inside the car (scene 1): node carshots.mjs [prefix]
import { launch } from './lib.mjs';
const pre = process.argv[2] || 'car';
const T = await launch({ url: 'http://localhost:5173/?scene=1' }); const p = T.page;
await T.go(); await p.locator('#btnStart').click(); await T.sleep(6500);
const views = JSON.parse(process.argv[3] || '[["fwd",0,-0.05],["seat",-1.55,-0.6],["seat2",-1.3,-0.5],["seat3",-1.8,-0.75],["left",1.2,-0.2],["back",-2.3,-0.2]]');
for (const [n, yaw, pitch] of views) {
  await p.evaluate(({ yaw, pitch }) => { G.player.yaw = yaw; G.player.pitch = pitch; }, { yaw, pitch });
  await T.sleep(900); await T.shot(pre + '-' + n);
}
await T.browser.close();
