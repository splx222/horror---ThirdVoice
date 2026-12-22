// CPU profile of the background prewarm: what is slow inside World.upload: node warmprof.mjs [fnName]
import { launch } from './lib.mjs';
const target = process.argv[2] || 'upload';
const T = await launch({ url: 'http://localhost:5173/?scene=0' }); const p = T.page; const cdp = await T.ctx.newCDPSession(p);
await T.go();
await cdp.send('Profiler.enable'); await cdp.send('Profiler.setSamplingInterval', { interval: 250 }); await cdp.send('Profiler.start');
await p.locator('#btnStart').click();
await p.waitForFunction(() => G.prewarmed, null, { timeout: 90000 });
const { profile } = await cdp.send('Profiler.stop');
const byId = new Map(profile.nodes.map((n) => [n.id, n])); const parent = new Map(); for (const n of profile.nodes) for (const c of n.children || []) parent.set(c, n.id);
const key = (n) => `${n.callFrame.functionName || '(anon)'} ${n.callFrame.url.replace(/^.*\/(src|deps)\//, '').replace(/\?.*$/, '')}:${n.callFrame.lineNumber + 1}`;
const self = new Map(), incl = new Map(); let i = 0, tot = 0;
for (const id of profile.samples) { const d = (profile.timeDeltas[i++] || 0) / 1000; let under = false; for (let q = id; q; q = parent.get(q)) if (byId.get(q).callFrame.functionName === target) { under = true; break; } if (!under) continue; tot += d;
  const n = byId.get(id); self.set(key(n), (self.get(key(n)) || 0) + d); const seen = new Set(); for (let q = id; q; q = parent.get(q)) { const k = key(byId.get(q)); if (seen.has(k)) continue; seen.add(k); incl.set(k, (incl.get(k) || 0) + d); } }
console.log('under', target, tot.toFixed(0), 'ms');
console.log('-- self'); for (const [k, v] of [...self].sort((a, b) => b[1] - a[1]).slice(0, 16)) console.log(v.toFixed(1).padStart(7), k);
console.log('-- inclusive'); for (const [k, v] of [...incl].sort((a, b) => b[1] - a[1]).slice(0, 26)) console.log(v.toFixed(1).padStart(7), k);
await T.browser.close();
