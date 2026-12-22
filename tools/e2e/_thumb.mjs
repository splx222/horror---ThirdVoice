import { launch } from './lib.mjs';
const T = await launch({ url: 'http://localhost:5173/?scene=5' }); const p = T.page;
await T.go(); await p.locator('#btnStart').click(); await T.sleep(7000);
await p.evaluate(() => { const P = G.player; P.yaw = Math.PI / 2; P.pitch = -0.05; P.moveLocked = true;
  const L = new G.THREE.PointLight(0xfff2e0, 2.2, 3, 1.2); L.position.set(0.25, 0.25, 0.15); P.camera.add(L);
  G.hands.POSES.__c = { p: [0.1, -0.3, -0.2], r: [0.6, -0.2, 0], hand: [0.05, -0.11, -0.27], aim: [0.2, 0.5, -1.2] }; G.hands.GRIP.__c = 0.92; G.hands.pose('R', '__c'); G.hands.pose('L', 'rest'); });
const C = [[0.12, -0.5, 0.58, -0.68, -0.5, -0.6, 0.6, 0.7], [0.12, -0.7, 0.58, -0.9, -0.5, -0.7, 0.4, 0.5], [0.12, -0.3, 0.58, -0.8, -0.5, -0.9, 0.7, 0.6]];
for (const [i, c] of C.entries()) {
  await p.evaluate((c) => { const H = G.hands; H.__c = c; if (!H.__f0) { H.__f0 = H._fingers; H._fingers = function (arm, grip, t, tr) { H.__f0.call(this, arm, grip, t, tr); const T = arm.userData.thumb, g = Math.min(1, grip * 1.05), c = H.__c; T.root.rotation.set(c[0] + g * c[1], c[2] + g * c[3], c[4] + g * c[5]); T.t1.rotation.x = -(0.08 + g * c[6]); T.t2.rotation.x = -(0.08 + g * c[7]); }; } }, c);
  await T.sleep(700); await T.shot('thumb_' + i);
}
await T.browser.close();
