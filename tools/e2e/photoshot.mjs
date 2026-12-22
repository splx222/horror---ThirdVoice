// Pick up and examine an item in the car (photo by default), screenshot front and back. node photoshot.mjs [key]
import { launch } from './lib.mjs';
const key = process.argv[2] || 'photo';
const T = await launch({ url: 'http://localhost:5173/?scene=1' }); const p = T.page;
await T.go(); await p.locator('#btnStart').click(); await T.sleep(6500);
await p.evaluate(() => { G.player.yaw = -1.75; G.player.pitch = -0.72; }); await T.sleep(900); await T.shot('photo-seat');
await p.evaluate((key) => { const it = G.world.areas.ground.inter.find((q) => q.key === key || (q.label && String(typeof q.label === 'function' ? q.label() : q.label).includes('Фотограф'))); window.__it = it; it.onUse(); }, key);
await T.sleep(2200); await T.shot('photo-front');
await p.mouse.move(640, 360); await p.evaluate(() => { const ex = G.itemsSys; if (ex.spin) ex.spin.rotation.x += Math.PI; else if (ex.ex && ex.ex.spin) ex.ex.spin.rotation.x += Math.PI; });
await T.sleep(800); await T.shot('photo-back');
console.log(T.errors.slice(-5).join('\n'));
await T.browser.close();
