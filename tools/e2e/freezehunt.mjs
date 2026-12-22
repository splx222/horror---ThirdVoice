// Freeze hunt: the full story with the bot (like t2-full), plus a human-like look-around and flashlight toggles after
// every step, with a CPU profile running. Every frame longer than LIMIT ms is listed with what the main thread did
// during it (top functions by self time, and the game function it happened under).
//   node freezehunt.mjs [limitMs=30] [ending=A]
import fs from 'fs';
import { launch } from './lib.mjs';
const LIMIT = +(process.argv[2] || 30), ending = process.argv[3] || 'A';
const T = await launch({ url: 'http://localhost:5173/?debug' }); const p = T.page; const cdp = await T.ctx.newCDPSession(p);
await p.addInitScript((LIMIT) => {
  window.__long = []; window.__nfr = 0; let l = performance.now();
  const f = () => { const n = performance.now(); window.__nfr++; if (n - l > LIMIT && window.G && G.started) window.__long.push({ a: l, b: n, sc: G.state.scene, zone: G.world && G.world.zone && G.world.zone.name, prog: G.renderer && G.renderer.gl.info.programs ? G.renderer.gl.info.programs.length : 0, tex: G.renderer ? G.renderer.gl.info.memory.textures : 0, geo: G.renderer ? G.renderer.gl.info.memory.geometries : 0 }); l = n; requestAnimationFrame(f); };
  requestAnimationFrame(f);
  window.__mark = () => { const t = performance.now(); (function __SYNC_MARK__() { const e = performance.now() + 30; while (performance.now() < e); })(); return t; };
}, LIMIT);
await T.go();
await cdp.send('Profiler.enable'); await cdp.send('Profiler.setSamplingInterval', { interval: 500 });
const segs = [];
async function profStart(name) { await cdp.send('Profiler.start'); const t = await p.evaluate(() => window.__mark()); return { name, t }; }
async function profStop(seg) { const { profile } = await cdp.send('Profiler.stop'); seg.profile = profile; segs.push(seg); }
let seg = await profStart('start');
await p.locator('#btnStart').click();
await T.sleep(1500);
for (let i = 0; i < 8; i++) { await p.keyboard.press('Space'); await T.sleep(400); }
T.check('reached scene 1', await T.until(() => G.state.scene >= 1, 120, 'scene 1'));
await T.sleep(2000);
await profStop(seg);
await p.evaluate((s) => eval(s), fs.readFileSync('steps/boot.js', 'utf8'));
await p.evaluate((s) => eval(s), fs.readFileSync('steps/endw.js', 'utf8'));
await p.evaluate((c) => { window.CHOICE = c; }, ending);
// a slow full turn (and back) with the flashlight toggled off and on: what a player does on entering a room
const look = async () => {
  await p.evaluate(() => new Promise((res) => { const P = G.player; if (G.actBusy || P.seat || G.ui.blocking) return res(); const y0 = P.yaw, t0 = performance.now(); const f = () => { const k = (performance.now() - t0) / 2600; if (k >= 1) { P.yaw = y0; return res(); } P.yaw = y0 + k * Math.PI * 2; P.pitch = Math.sin(k * 6.28) * 0.35; requestAnimationFrame(f); }; f(); }));
  if (await p.evaluate(() => G.has && G.has('flashlight') && !G.actBusy)) { await p.keyboard.press('KeyF'); await T.sleep(500); await p.keyboard.press('KeyF'); }
};
const order = [['p1', 1], ['p2', 2], ['p3', 3], ['p4', 4], ['p5', 5], ['p6', 6], ['p7b', 7], ['p8', 8], ['p9', 9], ['p10', 10], ['p11', 11]];
for (const [name, n] of order) {
  seg = await profStart(name);
  await p.evaluate((s) => eval(s), fs.readFileSync(`steps/${name}.js`, 'utf8'));
  const done = name === 'p1' ? 'RUN1_DONE' : `RUN${n}_DONE`;
  // the look-around runs after the step (during one it could spoil the bot's aim)
  const ok = await T.until(`window.${done} === true`, 420, name);
  if (ok) { await look().catch(() => {}); await T.sleep(300); }
  await profStop(seg);
  T.check(`step ${name} (scene ${await p.evaluate(() => G.state.scene)})`, ok);
  if (!ok) break;
}
T.check('ending reached', await T.until(() => G.state.ended === true, 200, 'ending'));
const long = await p.evaluate(() => window.__long), nfr = await p.evaluate(() => window.__nfr);
// attribution
const out = []; const agg = new Map();
for (const sg of segs) {
  const pr = sg.profile, byId = new Map(pr.nodes.map((q) => [q.id, q])), parent = new Map(); for (const q of pr.nodes) for (const c of q.children || []) parent.set(c, q.id);
  const ts = []; let t = pr.startTime; for (let i = 0; i < pr.samples.length; i++) { t += pr.timeDeltas[i] || 0; ts.push(t / 1000); }
  let off = null; for (let i = 0; i < pr.samples.length && off === null; i++) for (let q = pr.samples[i]; q; q = parent.get(q)) if (byId.get(q).callFrame.functionName === '__SYNC_MARK__') { off = ts[i] - sg.t; break; }
  if (off === null) { out.push(`segment ${sg.name}: no sync mark`); continue; }
  const fk = (q) => `${q.callFrame.functionName || '(anon)'} ${q.callFrame.url.replace(/^.*\/(src|deps|node_modules)\//, '').replace(/\?.*$/, '')}:${q.callFrame.lineNumber + 1}`;
  for (const L of long) {
    const a = L.a + off, b = L.b + off; if (a < ts[0] || b > ts[ts.length - 1]) continue;
    const self = new Map(), game = new Map(); let tot = 0;
    for (let i = 0; i < ts.length; i++) { if (ts[i] < a || ts[i] > b) continue; const d = (pr.timeDeltas[i + 1] || 500) / 1000; tot += d; const nd = byId.get(pr.samples[i]); const k = fk(nd); self.set(k, (self.get(k) || 0) + d);
      let g = null, chain = []; for (let q = pr.samples[i]; q; q = parent.get(q)) { const c = byId.get(q).callFrame; if (/\/src\//.test(c.url)) chain.push(fk(byId.get(q))); } g = chain.slice(0, 3).join(' < ') || k; game.set(g, (game.get(g) || 0) + d); }
    const top = (m, n) => [...m].sort((x, y) => y[1] - x[1]).slice(0, n).map(([k, v]) => `${v.toFixed(0)}ms ${k}`).join(' | ');
    out.push(`${(L.b - L.a).toFixed(0)}ms sc${L.sc} ${L.zone || ''} prog${L.prog} tex${L.tex} geo${L.geo} [${sg.name}]\n    self: ${top(self, 4)}\n    game: ${top(game, 3)}`);
    const g0 = [...game].sort((x, y) => y[1] - x[1])[0]; if (g0) agg.set(g0[0], (agg.get(g0[0]) || [0, 0]).map((v, i) => v + (i ? (L.b - L.a) : 1)));
  }
}
fs.writeFileSync('shots/freezehunt.txt', out.join('\n'));
console.log(`frames: ${nfr}, longer than ${LIMIT} ms: ${long.length}`);
console.log('by cause (count, total ms):'); for (const [k, v] of [...agg].sort((x, y) => y[1][1] - x[1][1]).slice(0, 25)) console.log(`  ${v[0]}x ${v[1].toFixed(0)}ms  ${k}`);
console.log('details: shots/freezehunt.txt');
process.exitCode = (await T.report()) ? 0 : 1;
