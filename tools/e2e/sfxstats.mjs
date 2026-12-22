import fs from 'fs';
import { rawMap } from '../raw-audio.mjs';
import { chromium } from 'playwright';
const b = await chromium.launch({ channel: 'chrome', headless: true, args: ['--autoplay-policy=no-user-gesture-required'] });
const p = await b.newPage(); p.on('console', (m) => { if (m.type() === 'error') console.log('ERR', m.text()); });
await p.goto('http://localhost:5173/tools/sfx-lab.html'); await p.waitForFunction(() => window.ready);
const syn = await p.evaluate(() => window.synthStats());
const files = Object.values(rawMap('../../assets-src/sfx-raw')).filter((f) => !f.startsWith('@join/')); // subfolders included; a recording stored in parts is skipped (Vite cannot join it)
const fst = {};
for (const f of files) fst[f] = await p.evaluate((f) => window.fileStats(f), f);
fs.writeFileSync('data/sfxstats.json', JSON.stringify({ syn, fst }, null, 1));
const r = (v) => (v === undefined ? '' : (+v).toFixed(1));
console.log('key'.padEnd(18), 'syn dur rms   | file dur  sr ch rms peak lead tail');
const keys = new Set([...Object.keys(syn), ...files.map((f) => f.replace(/\.(mp3|wav|ogg)$/, ''))]);
for (const k of [...keys].sort()) { const s = syn[k] || syn[k.replace(/_\d+$/, '')] || {}; const fn = files.find((f) => f.replace(/\.(mp3|wav|ogg)$/, '') === k); const x = fn ? fst[fn] : null;
  console.log(k.padEnd(18), r(s.dur).padStart(5), r(s.rmsDb).padStart(6), ' |', x ? [r(x.dur).padStart(6), x.sr, x.ch, r(x.rmsDb).padStart(6), r(x.peakDb).padStart(5), r(x.lead).padStart(4), r(x.tail).padStart(4)].join(' ') : '   ---- missing'); }
await b.close();
