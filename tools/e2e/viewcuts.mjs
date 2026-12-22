// Draw the envelope around each risky boundary so the cut points can be inspected by eye.
import fs from 'fs';
import { chromium } from 'playwright';
const FILES = { Daniel: { minLen: 0.06, thr: 0.01 }, Elizabeth: { minLen: 0.06, thr: 0.01 }, Imitiation: {}, Scientist1: {}, Scientist2: {}, Radio: {}, Echo: {}, Subject: {}, 'little daniel': {}, director: {}, guard: {}, Alert: {} };
const b = await chromium.launch({ channel: 'chrome', headless: true });
const p = await b.newPage({ viewport: { width: 1400, height: 400 } }); await p.goto('http://localhost:5173/tools/analyze.html');
const only = process.argv[2];
for (const [name, opts] of Object.entries(FILES)) {
  if (only && only !== name) continue;
  await p.evaluate((n) => window.load(n), name);
  const n = await p.evaluate((o) => {
    const r = safeSplit(o); const {env} = S; const segs = r.segs; const rows = segs.length;
    const c = document.createElement('canvas'); c.width = 1400; c.height = rows * 70 + 10; document.body.innerHTML = ''; document.body.style.margin = 0; document.body.appendChild(c);
    const x = c.getContext('2d'); x.fillStyle = '#111'; x.fillRect(0, 0, c.width, c.height); x.font = '12px monospace';
    segs.forEach((s, i) => {
      const y0 = i * 70 + 5, t0 = s.a - 0.6, t1 = s.b + 0.6, sx = (t) => 240 + (t - t0) / (t1 - t0) * 1150;
      x.fillStyle = '#ddd'; x.fillText(s.id, 4, y0 + 14); x.fillText((s.b - s.a).toFixed(2) + 's r' + s.ratio, 4, y0 + 30); x.fillStyle = '#9ab'; x.fillText((S.txt[i] || '').slice(0, 30), 4, y0 + 46); x.fillText((S.txt[i] || '').slice(30, 60), 4, y0 + 60);
      x.strokeStyle = '#6cf'; x.beginPath();
      for (let t = t0; t < t1; t += 0.01) { const v = env[Math.round(t / 0.01)] || 1e-6; const db = Math.max(-80, 20 * Math.log10(v)); const yy = y0 + 64 - (db + 80) / 80 * 60; t === t0 ? x.moveTo(sx(t), yy) : x.lineTo(sx(t), yy); }
      x.stroke();
      x.fillStyle = 'rgba(80,255,120,0.12)'; x.fillRect(sx(s.a), y0, sx(s.b) - sx(s.a), 64);
      x.strokeStyle = '#f55'; for (const t of [s.oldA - 0.07, s.oldB + 0.14]) { x.beginPath(); x.moveTo(sx(t), y0); x.lineTo(sx(t), y0 + 64); x.stroke(); }
      x.strokeStyle = '#5f5'; for (const t of [s.a, s.b]) { x.beginPath(); x.moveTo(sx(t), y0); x.lineTo(sx(t), y0 + 64); x.stroke(); }
      x.strokeStyle = '#555'; const ly = y0 + 64 - (20 * Math.log10(r.low) + 80) / 80 * 60; x.beginPath(); x.moveTo(240, ly); x.lineTo(1390, ly); x.stroke();
    });
    return rows;
  }, opts);
  await p.setViewportSize({ width: 1400, height: n * 70 + 10 });
  await p.screenshot({ path: `shots/cuts-${name.replace(' ', '_')}.png`, fullPage: true });
}
await b.close();
