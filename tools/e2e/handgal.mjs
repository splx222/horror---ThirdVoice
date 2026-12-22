// Hand gallery: every visible pose, both hands, lit plainly, plus the car (wheel / ready / examine). node handgal.mjs [prefix]
import { launch } from './lib.mjs';
const pre = process.argv[2] || 'hg';
const T = await launch({ url: 'http://localhost:5173/?scene=5' }); const p = T.page;
await T.go(); await p.locator('#btnStart').click(); await T.sleep(7000);
await p.evaluate(() => { const P = G.player; P.yaw = Math.PI / 2; P.pitch = -0.05; P.moveLocked = true; G.flashlight && G.flashlight.toggle(false);
  const L = new G.THREE.PointLight(0xfff2e0, 2.2, 3, 1.2); L.position.set(0.25, 0.25, 0.15); P.camera.add(L); window.__L = L; });
const poses = [['offer', 'offer'], ['reach', 'reach'], ['grab', 'grab'], ['push', 'push'], ['ear', 'rest'], ['hug', 'hug'], ['examine', 'examine']];
for (const [r, l] of poses) { await p.evaluate(([r, l]) => { G.hands.pose('R', r); G.hands.pose('L', l); }, [r, l]); await T.sleep(1100); await T.shot(pre + '_' + r); }
// close-up of the open hand and of a fist
await p.evaluate(() => { G.hands.POSES.__c = { p: [0.1, -0.3, -0.2], r: [0.6, -0.2, 0], hand: [0.05, -0.11, -0.27], aim: [0.45, 0.35, -0.35] }; G.hands.GRIP.__c = 0.05; G.hands.pose('R', '__c'); G.hands.pose('L', 'rest'); }); await T.sleep(1100); await T.shot(pre + '_closeOpen');
await p.evaluate(() => { G.hands.GRIP.__c = 0.9; G.hands.pose('R', 'rest'); }); await T.sleep(300); await p.evaluate(() => G.hands.pose('R', '__c')); await T.sleep(1100); await T.shot(pre + '_closeFist');
await p.evaluate(() => { G.hands.POSES.__d = { p: [0.1, -0.3, -0.2], r: [0.6, -0.2, 0], hand: [0.05, -0.13, -0.27], aim: [0.5, 0.3, -2.75] }; G.hands.GRIP.__d = 0.15; G.hands.pose('R', '__d'); }); await T.sleep(1100); await T.shot(pre + '_closePalm');
// tremor
await p.evaluate(() => { G.player.tremor = 0.4; G.hands.pose('R', 'offer'); G.hands.pose('L', 'offer'); }); await T.sleep(1100); await T.shot(pre + '_tremor'); await p.evaluate(() => { G.player.tremor = 0; });
await T.report(); await T.browser.close();
