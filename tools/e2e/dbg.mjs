import { chromium } from 'playwright';
const b = await chromium.launch({ channel: 'chrome', headless: true }); const p = await b.newPage(); await p.goto('http://localhost:5173/tools/analyze.html');
await p.evaluate(() => window.load('Daniel'));
console.log(await p.evaluate(() => { const r = safeSplit({ minLen: 0.06, thr: 0.01 }); const pl = plan({ minLen: 0.06, thr: 0.01 }); const out = []; for (let i = 8; i < 11; i++) { const s = r.segs[i]; out.push(`${s.id} plan ${pl.segs[i].a}-${pl.segs[i].b}  lo ${s.lo.toFixed(2)} hi ${s.hi.toFixed(2)}  clip ${s.a.toFixed(2)}-${s.b.toFixed(2)}`); }
 const env = S.env; let str = ''; for (let t = 30.0; t < 40; t += 0.05) {} return out.join('\n') + '\nlow ' + r.low + ' dur ' + S.buf.duration.toFixed(2); }));
await b.close();
