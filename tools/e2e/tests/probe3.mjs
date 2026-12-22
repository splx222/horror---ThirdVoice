import fs from 'fs';
import { launch } from '../lib.mjs';
const T = await launch({ url: 'http://localhost:5173/?debug&scene=5' }); const p = T.page;
await T.go(); await p.locator('#btnStart').click(); await T.sleep(9000);
await p.evaluate(s => eval(s), fs.readFileSync('steps/boot.js', 'utf8'));
const pos = () => p.evaluate(() => G.player.pos.toArray().map(v => +v.toFixed(1)));
await p.evaluate(() => { G.player.yaw = Math.PI / 2; G.player.pitch = 0; });
await p.keyboard.down('KeyW'); await p.waitForFunction(() => G.player.pos.x < -25.7, null, { timeout: 30000 }); await p.keyboard.up('KeyW');
console.log('at', await pos());
// look at the door handle (north wall) and read what the crosshair sees

await T.sleep(400);
const aim = await p.evaluate(() => { const it = G.world.pick(G.player.camera, 2.6); return it ? (typeof it.label === 'function' ? it.label(it) : it.label) : null; });
console.log('crosshair sees:', aim);
await p.keyboard.press('KeyE'); await T.sleep(2500);
console.log('after E labels:', await p.evaluate(() => BOT.labels().filter(l => /шкаф|кассет|Взять/.test(l)).join(' | ')));
await T.shot('probe3'); await T.browser.close();
