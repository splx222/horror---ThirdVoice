// Wipers: they sweep, their blades lie on the glass, and the glass they pass over is cleared of beads.
import { launch } from './lib.mjs';
const T = await launch({ url: 'http://localhost:5173/?scene=1' }); const p = T.page;
await T.go(); await p.locator('#btnStart').click(); await T.sleep(6500);
await p.evaluate(() => { G.player.yaw = 0; G.player.pitch = 0.05; });
const stat = () => p.evaluate(() => { const car = G.world.areas.ground.props.car, gr = car.wsRain, s = gr.s; const W = car.wipers;
  const inSweep = (d) => W.some((w) => { const cx = gr.tx_(w.px), cy = gr.ty_(w.py), dx = d.x - cx, dy = cy - d.y, r = Math.hypot(dx, dy) / s, a = Math.atan2(dy, dx); return r > w.r0 + 0.02 && r < w.r1 - 0.02 && a > w.a0 + 0.05 && a < w.a1 - 0.05; });
  return { all: gr.drops.length, swept: gr.count(inSweep), ang: car.wiperAngles().map((a) => +a.toFixed(2)), t: +car.wipeT.toFixed(2) }; });
const seq = [];
for (let i = 0; i < 12; i++) { const s = await stat(); seq.push(s); if (i % 3 === 0) await T.shot('wiper_' + i); await T.sleep(220); }
for (const tt of [0.15, 0.3, 0.6]) { await p.evaluate((tt) => G.until(() => { const c = G.world.areas.ground.props.car; return Math.abs(c.wipeT - tt) < 0.03; }, 10), tt); await T.shot('wiperT_' + tt); }
console.log(seq.map((s) => `t=${s.t} ang=${s.ang} drops=${s.all} inSweep=${s.swept}`).join('\n'));
// right after a full sweep passes: the swept area should be nearly empty
await p.evaluate(async () => { const c = G.world.areas.ground.props.car; c.wsRain.rate = 0; await G.until(() => c.wipeT < 0.1, 10); await G.until(() => c.wipeT > 0.86, 10); });
const after = await stat(); await p.evaluate(() => { G.world.areas.ground.props.car.wsRain.rate = 46; }); console.log('after the sweep:', JSON.stringify(after));
T.check('swept area cleared', after.swept <= Math.max(3, after.all * 0.05), JSON.stringify(after));
// view from outside, wipers mid-sweep
await p.evaluate(() => G.until(() => { const c = G.world.areas.ground.props.car; return c.wipeT > 0.3 && c.wipeT < 0.4; }, 10));
await p.evaluate(() => { const P = G.player; P.setSeat(null); P.teleport(0, 0, -4.2, Math.PI); P.pitch = -0.18; G.player.moveLocked = true; G.time0 = G.time; });
await T.sleep(400); await T.shot('wiper_out');
await T.report(); await T.browser.close();
