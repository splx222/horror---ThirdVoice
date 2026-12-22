import { chromium } from 'playwright';
import { rawMap } from '../raw-audio.mjs';
const b = await chromium.launch({ channel: 'chrome', headless: true }); const p = await b.newPage();
await p.goto('http://localhost:5173/tools/sfx-lab.html');
const RAWMAP = rawMap('../../assets-src/sfx-raw');
for (const k0 of process.argv.slice(2)) { const k = RAWMAP[k0] || k0 + '.mp3';
  const r = await p.evaluate(async (k) => { const ab = await (await fetch('/assets-src/sfx-raw/' + k)).arrayBuffer(); const ctx = new OfflineAudioContext(1, 1, 48000); const buf = await ctx.decodeAudioData(ab); const d = buf.getChannelData(0), sr = buf.sampleRate, f = Math.floor(sr * 0.25), out = [];
    for (let i = 0; i + f <= d.length; i += f) { let s = 0; for (let j = 0; j < f; j++) s += d[i + j] * d[i + j]; out.push(Math.round(10 * Math.log10(s / f + 1e-12))); } return out; }, k);
  console.log(k0.padEnd(17), r.map((v) => (v < -60 ? ' .' : String(-v).padStart(2))).join(' '));
}
await b.close();
