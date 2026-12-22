// Full playthrough from the real start menu to Ending A (default, silent answers), sampling fps / scene timing / errors.
import fs from 'fs';
import { launch } from '../lib.mjs';
const ending = process.argv[2] || 'A';
const T = await launch({ url: 'http://localhost:5173/?debug' });
const p = T.page;
await p.addInitScript(() => { window.__fr = 0; window.__long = []; let l = performance.now(); const f = () => { window.__fr++; const n = performance.now(); if (n - l > 60 && window.G && G.started) window.__long.push([Math.round(n - l), G.state.scene, Math.round(n / 1000)]); l = n; requestAnimationFrame(f); }; requestAnimationFrame(f); });
await T.go();
await p.locator('#btnStart').click();
const t0 = Date.now(); const sec = () => ((Date.now() - t0) / 1000).toFixed(0);
const samples = []; let lastFr = 0, lastT = Date.now(), shotN = 0;
const sampler = setInterval(async () => {
  try {
    const s = await p.evaluate(() => ({ sc: G.state.scene, fr: window.__fr, area: G.world.zone && G.world.zone.name, calls: 0, tris: 0, mem: performance.memory ? Math.round(performance.memory.usedJSHeapSize / 1e6) : 0, tex: G.renderer.gl.info.memory.textures, geo: G.renderer.gl.info.memory.geometries }));
    const now = Date.now(); s.fps = (s.fr - lastFr) / ((now - lastT) / 1000); lastFr = s.fr; lastT = now; s.t = +sec(); samples.push(s);
    if (samples.length % 6 === 0 && shotN < 70) { await p.screenshot({ path: `shots/play-${String(shotN++).padStart(2, '0')}-sc${s.sc}.png` }); }
  } catch (e) { if (!globalThis.__se) { globalThis.__se = 1; console.log('sampler error: ' + e.message.slice(0, 200)); } }
}, 5000);
// real intro: skip the cards with Space (the phone call still plays), then wait for the car
await T.sleep(1500);
for (let i = 0; i < 8; i++) { await p.keyboard.press('Space'); await T.sleep(400); }
T.check('reached scene 1', await T.until(() => G.state.scene >= 1, 120, 'scene 1'));
await T.sleep(2000);
await p.evaluate(fs_boot => eval(fs_boot), fs.readFileSync('steps/boot.js', 'utf8'));
await p.evaluate(fs_e => eval(fs_e), fs.readFileSync('steps/endw.js', 'utf8'));
await p.evaluate((c) => { window.CHOICE = c; }, ending);
const order = [['p1', 1], ['p2', 2], ['p3', 3], ['p4', 4], ['p5', 5], ['p6', 6], ['p7b', 7], ['p8', 8], ['p9', 9], ['p10', 10], ['p11', 11]];
const marks = {};
for (const [name, n] of order) {
  const src = fs.readFileSync(`steps/${name}.js`, 'utf8');
  const st = Date.now();
  const r = await p.evaluate((s) => eval(s), src);
  const done = name === 'p1' ? 'RUN1_DONE' : `RUN${n}_DONE`;
  const ok = await T.until(`window.${done} === true`, 420, name);
  const logTail = await p.evaluate(() => BOT.log.slice(-2));
  marks[name] = { ok, secs: ((Date.now() - st) / 1000).toFixed(0), scene: await p.evaluate(() => G.state.scene) };
  T.check(`step ${name} finished (scene ${marks[name].scene}, ${marks[name].secs}s)`, ok, logTail.join(' | ').slice(0, 160));
  if (!ok) { await T.shot('stuck-' + name); break; }
}
T.check('ending reached', await T.until(() => G.state.ended === true, 200, 'ending'), 'ending=' + (await p.evaluate(() => G.state.ending)));
await T.sleep(1500); await T.shot('t2-end');
clearInterval(sampler);
const log = await p.evaluate(() => BOT.log); fs.writeFileSync('shots/t2-botlog.txt', log.join('\n'));
{ const lg = await p.evaluate(() => window.__long); console.log('long frames (>60 ms) after start:', lg.length, JSON.stringify(lg.slice(0, 30))); }
const fp = samples.map((s) => s.fps).filter((v) => v > 0).sort((a, b) => a - b);
T.check('median fps >= 60 (software GL headless)', fp[Math.floor(fp.length / 2)] >= 60, `median ${fp[Math.floor(fp.length / 2)]?.toFixed(0)}, p5 ${fp[Math.floor(fp.length * 0.05)]?.toFixed(0)}, min ${fp[0]?.toFixed(0)}`);
const last = samples[samples.length - 1] || {}; const first = samples[3] || {};
T.check('no runaway memory (heap < 400MB, textures +<60, geometries +<600 over the run)', last.mem < 400 && last.tex - first.tex < 60 && last.geo - first.geo < 600, `heap ${last.mem}MB tex ${first.tex}->${last.tex} geo ${first.geo}->${last.geo}`);
fs.writeFileSync('shots/t2-samples.json', JSON.stringify(samples));
console.log('\nSCENE TIMELINE (wall-clock, includes bot teleports):');
let prev = -1; for (const s of samples) if (s.sc !== prev) { console.log(`  t=${s.t}s scene ${s.sc} fps ${s.fps.toFixed(0)} tris ${s.tris} calls ${s.calls} heap ${s.mem}MB`); prev = s.sc; }
console.log('  total ' + sec() + 's');
process.exitCode = (await T.report()) ? 0 : 1;
