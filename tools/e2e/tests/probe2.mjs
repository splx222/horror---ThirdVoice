import fs from 'fs';
import { launch } from '../lib.mjs';
const T = await launch({ url: 'http://localhost:5173/?debug&auto&scene=5' }); const p = T.page;
await T.go(); await T.sleep(9000);
await p.evaluate(s => eval(s), fs.readFileSync('steps/boot.js', 'utf8'));
const out = await p.evaluate(async () => {
  const res = [];
  const d = BOT.find(/^Открыть$/).filter(it => G.act.anchorOf(it)().x < -25)[0];
  res.push('door? ' + !!d);
  if (d) { const ap = G.act.anchorOf(d)(); const n = BOT.nearPoint(ap); res.push('door at ' + ap.toArray().map(v=>v.toFixed(1)) + ' near ' + JSON.stringify(n) + ' player ' + G.player.pos.toArray().map(v=>v.toFixed(1)) + ' zone ' + (G.world.zone&&G.world.zone.name)); if (!n) return res; BOT.tp(n.x, n.z, n.yaw); await BOT.sleep(300); d.onUse(d); await BOT.sleep(500); await BOT.until(() => !G.actBusy, 20, 'act'); await BOT.sleep(800); }
  res.push('labels near: ' + BOT.labels().filter(l => { const m = l.match(/@(-?\d+),/); return m && +m[1] < -22; }).join(' | '));
  return res;
});
console.log(out.join('\n'));
await T.shot('probe2'); await T.browser.close();
