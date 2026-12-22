import { launch } from './lib.mjs';
const T = await launch(); const p = T.page;
await p.goto('http://localhost:5173/?scene=1&nointro'); await p.waitForFunction(() => window.G);
await p.locator('#btnStart').click().catch(() => {});
await T.sleep(9000);
const r = await p.evaluate(async () => { const A = G.audio; await A.samplesReady; const ks = Object.keys(A.samples); const bad = [];
  for (const k of ks) { const b = A.samples[k]; const d = b.getChannelData(0); let pk = 0; for (let i = 0; i < d.length; i += 7) pk = Math.max(pk, Math.abs(d[i])); if (pk < 0.01) bad.push(k); }
  return { n: ks.length, bad, sr: [...new Set(ks.map((k) => A.samples[k].sampleRate))], amb: Object.keys(A.amb) }; });
console.log(JSON.stringify(r)); console.log('errors', T.errors ? T.errors.slice(0, 5) : '');
await T.close?.(); process.exit(0);
