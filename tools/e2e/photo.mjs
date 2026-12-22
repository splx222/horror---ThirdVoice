// The mother's photo in the car: picked up and examined (front, then turned over).
import { launch } from './lib.mjs';
const T = await launch({ url: 'http://localhost:5173/?debug&scene=1' }); const p = T.page;
await T.go(); await p.locator('#btnStart').click(); await T.until(() => G.prewarmed, 150);
await T.until(() => G.itemsSys && G.world.areas.ground, 30);
p.evaluate(() => { G.itemsSys.examine('photo'); }).catch(() => {});
await T.sleep(1800); await T.shot('photo_examine');
await T.browser.close();
