// The double-clicked version: index.html opened as file:// must start, play voices from the embedded pack and reach the car.
import { launch } from '../lib.mjs';
import path from 'node:path';
const file = 'file:///' + path.resolve('../../index.html').split(path.sep).join('/');
const T = await launch({ url: file }); const p = T.page;
await T.go(file);
T.check('game object exists on file://', await p.evaluate(() => !!window.G && !!window.G.renderer));
T.check('audio pack loaded', await p.evaluate(() => !!window.__TV_AUDIO && Object.keys(window.__TV_AUDIO).length > 50), String(await p.evaluate(() => window.__TV_AUDIO && Object.keys(window.__TV_AUDIO).length)));
await p.locator('#btnStart').click(); await T.sleep(1500);
T.check('how-to / intro cards shown', await p.evaluate(() => G.ui.cardsOpen));
if (await p.evaluate(() => G.ui.howtoOpen)) { await p.keyboard.press('KeyE'); await T.sleep(800); } // the how-to-play screen comes first on a new game
await p.keyboard.press('Space'); await T.sleep(300);
await T.until('G.audio.voiceCache.has("PRO_01")', 30, 'PRO_01 loaded');
T.check('voice PRO_01 decoded from the pack', await p.evaluate(() => G.audio.hasVoice('PRO_01')));
await T.until('G.state.scene === 1', 60, 'scene 1');
T.check('reached the car (scene 1)', await p.evaluate(() => G.state.scene === 1));
await T.sleep(4000); await T.shot('file-car');
const fps = await T.fps(2000); T.check('renders frames', fps > 20, fps.toFixed(0) + ' fps');
// the module entry of index.html is refused by Chrome on file:// — expected, the classic build runs instead
T.errors = T.errors.filter((e) => !/main\.js|CORS|Failed to load module script/.test(e)); T.failed = T.failed.filter((e) => !/src\/main\.js/.test(e));
await T.report();
