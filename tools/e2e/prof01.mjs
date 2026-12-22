import { launch } from './lib.mjs';
const T = await launch(); const p = T.page;
const cdp = await T.ctx.newCDPSession(p);
await T.go('http://localhost:5173/?debug'); await p.locator('#btnStart').click();
for (let i = 0; i < 40; i++) { await T.sleep(500); await p.keyboard.press('Space'); await p.keyboard.press('KeyE'); if (await p.evaluate(() => G.state.scene >= 1)) break; }
await cdp.send('Profiler.enable'); await cdp.send('Profiler.setSamplingInterval', { interval: 500 }); await cdp.send('Profiler.start');
await T.until('G.state.scene === 1', 90, 's1'); await T.sleep(7000);
const { profile } = await cdp.send('Profiler.stop');
const byId = new Map(profile.nodes.map((n) => [n.id, n])); const parent = new Map(); for (const n of profile.nodes) for (const c of n.children || []) parent.set(c, n.id);
// find the densest 200 ms window of non-idle samples
let t = profile.startTime; const S = profile.samples.map((id, i) => { t += profile.timeDeltas[i]; return [t, id]; });
const name = (id) => { const n = byId.get(id); return n.callFrame.functionName || '(anon)'; };
const busy = S.filter(([, id]) => !/idle|program|garbage/.test(name(id)));
let best = [0, 0]; for (let i = 0, j = 0; i < busy.length; i++) { while (busy[i][0] - busy[j][0] > 200000) j++; if (i - j > best[1] - best[0]) best = [j, i]; }
console.log('densest 200ms window samples', best[1] - best[0]);
const agg = {}; for (let k = best[0]; k <= best[1]; k++) { let id = busy[k][1]; const stack = []; while (id && stack.length < 12) { const n = byId.get(id); stack.push((n.callFrame.functionName || '(anon)') + ':' + (n.callFrame.url || '').split('/').pop() + ':' + n.callFrame.lineNumber); id = parent.get(id); } const key = stack.slice(0, 7).join(' < '); agg[key] = (agg[key] || 0) + 1; }
for (const [k, v] of Object.entries(agg).sort((a, b) => b[1] - a[1]).slice(0, 10)) console.log(v, k);
const gc = S.filter(([, id]) => /garbage/.test(name(id))).length; console.log('GC samples total', gc);
await T.browser.close();
