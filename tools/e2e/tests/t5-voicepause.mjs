// A voice line must survive a pause: it resumes after the pause and its subtitle stays.
import { launch } from '../lib.mjs';
const T = await launch({ url: 'http://localhost:5173/?scene=5' }); const p = T.page;
await T.go(); await p.locator('#btnStart').click(); await T.sleep(7000);
await p.evaluate(() => { window._vd = null; window._v0 = performance.now(); G.say('LOG1_01', { wait: true }).then(() => { window._vd = performance.now() - window._v0; }).catch((e) => { window._vd = 'err ' + String(e); }); });
await T.sleep(2000); await p.evaluate(() => G.pause(true)); await T.sleep(10000);
const mid = await p.evaluate(() => ({ done: window._vd, sub: document.querySelector('#subs').textContent.slice(0, 40), ctx: G.audio.ctx.state }));
T.check('line not finished while paused', mid.done === null, JSON.stringify(mid));
T.check('subtitle still shown while paused', mid.sub.length > 5, mid.sub);
await p.evaluate(() => G.pause(false)); await T.until('window._vd !== null', 20, 'line end');
const d = await p.evaluate(() => window._vd);
T.check('line finishes after resume, total ≈ 8.4 s of audio + 10 s pause', typeof d === 'number' && d > 17000 && d < 21000, String(d));
await T.report();
