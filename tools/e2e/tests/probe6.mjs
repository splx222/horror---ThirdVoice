import { launch } from '../lib.mjs';
const T = await launch({ url: 'http://localhost:5173/?scene=11' }); const p = T.page;
await T.go(); await p.locator('#btnStart').click(); await T.sleep(8000);
await p.evaluate(() => { const a = G.world.areas.archive; const w = a.W(-199, 0, -39); G.player.teleport(w.x, w.y, w.z, Math.PI / 2 + 0.5); G.player.pitch = -0.05; G.flashlight.toggle(true); });
await T.sleep(1500); await T.shot('arch-shelves');
await p.evaluate(() => { G.player.yaw = Math.PI / 2 - 0.6; }); await T.sleep(800); await T.shot('arch-shelves2');
await T.report();
