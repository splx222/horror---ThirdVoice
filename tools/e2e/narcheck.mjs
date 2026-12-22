import { launch } from './lib.mjs';
const T = await launch(); const p = T.page;
await p.goto('http://localhost:5173/'); await p.waitForFunction(() => window.G);
await p.evaluate(() => { window.VLOG = []; const A = G.audio; const o = A.voice.bind(A); A.voice = (id, opt) => { const h = o(id, opt); VLOG.push([+(performance.now() / 1000).toFixed(1), id, h && h.duration ? +h.duration.toFixed(1) : null, A.hasVoice(id)]); return h; }; });
await p.locator('#btnStart').click();
await p.waitForFunction(() => G.started && G.state.scene === 0, null, { timeout: 30000 }); const t0 = Date.now();
await p.waitForFunction(() => G.state.scene >= 1, null, { timeout: 400000, polling: 500 }); console.log('intro took', ((Date.now() - t0) / 1000).toFixed(0), 's');
await T.sleep(1000);
// in the car: take the four items so Daniel comments, then let him leave
await T.sleep(40000);
console.log(JSON.stringify(await p.evaluate(() => VLOG)));
console.log('errors', JSON.stringify(T.errors || []));
process.exit(0);
