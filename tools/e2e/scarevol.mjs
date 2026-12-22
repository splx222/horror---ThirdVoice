// heard loudness (post-master, 43 ms RMS peak) of every random scare sound at its real placement vs. the player's own sounds
import { launch } from './lib.mjs';
const T = await launch(); const p = T.page; const ev = (fn, a) => p.evaluate(fn, a);
await T.go('http://localhost:5173/?debug&scene=5'); await p.locator('#btnStart').click();
await T.until('G.state.scene === 5 && !G.ui.blocking', 30, 's5'); await T.until('G.synthWarm', 90, 'warm'); await T.sleep(2000);
await ev(() => { G.noScares = true; G.noLightEvents = true; G.player.teleport(-10, -30, -39, Math.PI / 2); });
await T.sleep(1500);
const res = await ev(async () => {
  const A = G.audio, an = A.ctx.createAnalyser(); an.fftSize = 2048; A.masterN.connect(an); const buf = new Float32Array(an.fftSize);
  const measure = async (ms) => { let mx = -120, sum = 0, n = 0; const t0 = performance.now(); while (performance.now() - t0 < ms) { an.getFloatTimeDomainData(buf); let s = 0; for (const v of buf) s += v * v; const db = 10 * Math.log10(s / buf.length + 1e-12); mx = Math.max(mx, db); sum += db; n++; await new Promise((r) => setTimeout(r, 25)); } return { max: +mx.toFixed(1), mean: +(sum / n).toFixed(1) }; };
  const out = {}; out.__ambience = await measure(2500); A.bus.amb.gain.value = 0; for (const h of A.handles) if (h.o && h.o.loop) { h.pre.gain.cancelScheduledValues(0); h.pre.gain.value = 0; } G.world.ambient && 0; await new Promise((r) => setTimeout(r, 800)); out.__silence = await measure(1200);
  const cam = G.player.camera.position, ahead = () => cam.clone().add(G.player.flatForward.clone().multiplyScalar(1.1)).setY(cam.y - 0.3);
  out.__playerStep = (await Promise.all([measure(500), A.play('step_concrete_0', { vol: 0.6, rand: 0 })]))[0];
  await new Promise((r) => setTimeout(r, 400));
  out.__doorOpen = (await Promise.all([measure(2200), (A.play('doorOpenLatch', { pos: ahead(), vol: 0.5 }), A.play('doorCreak_0', { pos: ahead(), vol: 0.55 }))]))[0];
  await new Promise((r) => setTimeout(r, 600));
  out.__drawer = (await Promise.all([measure(1300), A.play('drawer', { pos: ahead(), vol: 0.5 })]))[0];
  await new Promise((r) => setTimeout(r, 600));
  const S = G.scares; const L = []; S.bag = []; for (let i = 0; i < 20; i++) L.push(S._pick('archive'));
  for (const e of L) { const r = []; for (let k = 0; k < 5; k++) { const m = measure(e.key === 'scareFan' || e.key === 'scareDrip' ? 7000 : 5000); S.play(e); r.push((await m).max); await new Promise((r) => setTimeout(r, 300)); } out[e.key] = { max: +([...r].sort((a, b) => a - b)[2]).toFixed(1), spread: +(Math.max(...r) - Math.min(...r)).toFixed(1), where: e.where, vol: e.vol }; }
  return out;
});
const TGT = { inwall: -25, near: -24, above: -24, wall: -25, behind: -23, far: -27 };
for (const [k, v] of Object.entries(res)) { const sug = v.where ? +(v.vol * Math.pow(10, (TGT[v.where] - v.max) / 20)).toFixed(2) : ''; console.log(k.padEnd(18), JSON.stringify(v), v.where ? 'target ' + TGT[v.where] + ' -> vol ' + sug : ''); }
await T.browser.close();
