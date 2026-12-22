import { launch } from './lib.mjs';
const T = await launch(); const p = T.page; const ev = (fn, a) => p.evaluate(fn, a);
await T.go('http://localhost:5173/?debug&scene=2'); await p.locator('#btnStart').click(); await T.sleep(6000);
for (const [k, n, pos, look] of [[0, 'door0', [-3.2, 1.5, 1.6], [-0.9, 0.9, 0]], [1, 'door1', [-3.2, 1.5, 1.6], [-0.9, 0.9, 0]], [1, 'door1b', [-2.6, 1.4, -1.6], [-0.9, 0.9, 0.2]], [0.6, 'door1c', [-0.4, 1.16, 0.22], [-1.5, 1.0, 0.3]]]) {
  await ev(([k, pos, look]) => { const car = G.world.areas.ground.props.car; car.door.open(k); car.setDome(0.8); G.flashlight.toggle(true); G.world.setMood({ ambient: [0xffffff, 1.2], hemi: [0xffffff, 0x888888, 1], fog: [0x101010, 0.01] }, true); const P = G.player; P.pos.set(pos[0], 0, pos[2]); P.eye = pos[1]; P.eyeStand = pos[1]; const dx = look[0] - pos[0], dy = look[1] - pos[1], dz = look[2] - pos[2]; P.yaw = Math.atan2(-dx, -dz); P.pitch = Math.atan2(dy, Math.hypot(dx, dz)); P.moveLocked = true; }, [k, pos, look]);
  await T.sleep(700); await p.screenshot({ path: `shots/look-${n}.png` });
}
await T.browser.close();
