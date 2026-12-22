// Re-split the ElevenLabs takes with safe boundaries and report edge energy; writes to assets-src/voice-split-v2/.
import fs from 'fs';
import { chromium } from 'playwright';
const OUT = '../../assets-src/voice-split-v2/'; fs.mkdirSync(OUT, { recursive: true });
const FILES = { Alert: {}, Daniel: { minLen: 0.06, thr: 0.01 }, Echo: {}, Elizabeth: { minLen: 0.06, thr: 0.01 }, Imitiation: {}, Radio: {}, Scientist1: {}, Scientist2: {}, Subject: {}, director: {}, guard: {}, 'little daniel': {} };
if (process.argv[2]) { const only = JSON.parse(process.argv[2]); for (const k of Object.keys(FILES)) if (!(k in only)) delete FILES[k]; Object.assign(FILES, only); }
const b = await chromium.launch({ channel: 'chrome', headless: true, args: ['--autoplay-policy=no-user-gesture-required'] });
const p = await b.newPage(); await p.goto('http://localhost:5173/tools/analyze.html');
const report = [];
for (const [name, opts] of Object.entries(FILES)) {
  await p.evaluate((n) => window.load(n), name);
  const r = await p.evaluate((o) => { const x = exportSafe(o); if (x.error) return x; const pl = plan(o); x.old = pl.segs.map((s, i) => { const prev = i ? pl.segs[i - 1].b : 0, next = i < pl.segs.length - 1 ? pl.segs[i + 1].a : S.buf.duration; const a = Math.max(s.a - 0.07, i ? (prev + s.a) / 2 : 0), b = Math.min(s.b + 0.14, i < pl.segs.length - 1 ? (s.b + next) / 2 : S.buf.duration); return edgeDb(a, b); }); return x; }, opts);
  if (r.error) { console.log(name, 'ERROR', JSON.stringify(r)); continue; }
  console.log(`\n## ${name}  thr ${r.thr} low ${r.low.toFixed(4)}  longest unchosen gaps ${r.maxUnchosen}`);
  r.clips.forEach((c, i) => {
    fs.writeFileSync(OUT + c.id + '.wav', Buffer.from(c.b64, 'base64'));
    const o = r.old[i]; const flag = (o.start > -24 || o.end > -24) ? '  <-- old edge was loud' : '';
    console.log(`  ${c.id.padEnd(12)} ${String(c.oldDur).padStart(5)}s -> ${String(c.dur).padStart(5)}s  +${c.grewStart}/+${c.grewEnd}  ratio ${c.ratio}  edges old ${o.start}/${o.end} dB new ${c.edge.start}/${c.edge.end} dB${flag}`);
    report.push({ name, ...c, b64: undefined, old: o });
  });
}
fs.writeFileSync(OUT + 'report.json', JSON.stringify(report, null, 1));
await b.close();
