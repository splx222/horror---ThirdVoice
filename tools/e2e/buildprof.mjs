// CPU profile of building one area: node buildprof.mjs archive  -> top functions by self time, and by inclusive time for app code
import { launch } from './lib.mjs';
const name = process.argv[2] || 'archive';
const T = await launch({ url: 'http://localhost:5173/?scene=1' }); const p = T.page; const cdp = await T.ctx.newCDPSession(p);
await T.go(); await p.locator('#btnStart').click(); await T.sleep(2500);
await p.evaluate(() => { G.story.go = () => {}; G.token++; });
await cdp.send('Profiler.enable'); await cdp.send('Profiler.setSamplingInterval', { interval: 200 }); await cdp.send('Profiler.start');
const ms = await p.evaluate((n) => { const t0 = performance.now(); G.world.ensure(n); return performance.now() - t0; }, name);
const { profile } = await cdp.send('Profiler.stop');
const byId = new Map(profile.nodes.map((n) => [n.id, n])); const parent = new Map(); for (const n of profile.nodes) for (const c of n.children || []) parent.set(c, n.id);
const self = new Map(), incl = new Map(); const dt = profile.timeDeltas; let i = 0;
const key = (n) => `${n.callFrame.functionName || '(anon)'} ${n.callFrame.url.replace(/^.*\/src\//, '').replace(/\?.*$/, '')}:${n.callFrame.lineNumber + 1}`;
for (const id of profile.samples) { const d = (dt[i++] || 0) / 1000; const n = byId.get(id); self.set(key(n), (self.get(key(n)) || 0) + d); const seen = new Set(); for (let q = id; q; q = parent.get(q)) { const k = key(byId.get(q)); if (seen.has(k)) continue; seen.add(k); incl.set(k, (incl.get(k) || 0) + d); } }
console.log(name, 'build', ms.toFixed(0), 'ms');
console.log('-- self'); for (const [k, v] of [...self].sort((a, b) => b[1] - a[1]).slice(0, 18)) console.log(v.toFixed(1).padStart(7), k);
console.log('-- inclusive (src)'); for (const [k, v] of [...incl].filter(([k]) => / (world|engine|interaction|story)\//.test(k)).sort((a, b) => b[1] - a[1]).slice(0, 30)) console.log(v.toFixed(1).padStart(7), k);
await T.browser.close();
