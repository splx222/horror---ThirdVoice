// heard loudness of every loud jolt (src/audio/scares.js LOUD) at its real placement vs. the player's own door and steps
import { launch } from './lib.mjs';
const T = await launch(); const p = T.page; const ev = (fn, a) => p.evaluate(fn, a);
await T.go('http://localhost:5173/?debug&scene=5'); await p.locator('#btnStart').click();
await T.until('G.state.scene === 5 && !G.ui.blocking', 30, 's5'); await T.until('G.synthWarm', 90, 'warm'); await T.sleep(2000);
await ev(() => { G.noScares = true; G.noLightEvents = true; G.player.teleport(-10, -30, -39, Math.PI / 2); });
await T.sleep(1500);
const res = await ev(async () => {
  const A = G.audio, an = A.ctx.createAnalyser(); an.fftSize = 2048; A.masterN.connect(an); const buf = new Float32Array(an.fftSize);
  const measure = async (ms) => { let mx = -120; const t0 = performance.now(); while (performance.now() - t0 < ms) { an.getFloatTimeDomainData(buf); let s = 0; for (const v of buf) s += v * v; mx = Math.max(mx, 10 * Math.log10(s / buf.length + 1e-12)); await new Promise((r) => setTimeout(r, 25)); } return +mx.toFixed(1); };
  A.bus.amb.gain.value = 0; for (const h of A.handles) if (h.o && h.o.loop) { h.pre.gain.cancelScheduledValues(0); h.pre.gain.value = 0; } await new Promise((r) => setTimeout(r, 800));
  const cam = G.player.camera.position, ahead = () => cam.clone().add(G.player.flatForward.clone().multiplyScalar(1.1)).setY(cam.y - 0.3), out = {};
  out.__step = (await Promise.all([measure(500), A.play('step_concrete_0', { vol: 0.6, rand: 0 })]))[0]; await new Promise((r) => setTimeout(r, 400));
  out.__door = (await Promise.all([measure(2200), (A.play('doorOpenLatch', { pos: ahead(), vol: 0.5 }), A.play('doorCreak_0', { pos: ahead(), vol: 0.55 }))]))[0]; await new Promise((r) => setTimeout(r, 600));
  const S = G.scares; const LOUD = S.constructor.LOUD || window.__LOUD; S.loudBag = []; const seen = new Set();
  for (let i = 0; i < 40; i++) { const pk = S._pickLoud(); if (!pk || seen.has(pk.key)) continue; seen.add(pk.key); const r = [];
    for (let k = 0; k < 3; k++) { const m = measure(3500); S.playLoud(pk); r.push(await m); await new Promise((q) => setTimeout(q, 500)); }
    r.sort((a, b) => a - b); out[pk.key] = { where: pk.entry.where, vol: pk.entry.vol, max: r[1] }; }
  return out;
});
const TGT = -11;
for (const [k, v] of Object.entries(res)) console.log(k.padEnd(16), JSON.stringify(v), v.where ? '-> vol ' + +(v.vol * Math.pow(10, (TGT - v.max) / 20)).toFixed(2) : '');
await T.browser.close();
