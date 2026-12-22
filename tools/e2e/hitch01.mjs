import { launch } from './lib.mjs';
const T = await launch(); const p = T.page;
await p.addInitScript(() => { window.__long = []; let l = performance.now(); const f = () => { const n = performance.now(); if (n - l > 50 && window.G && G.started) window.__long.push([Math.round(n - l), G.state.scene, +(n / 1000).toFixed(1), !!G.prewarmed]); l = n; requestAnimationFrame(f); }; requestAnimationFrame(f); });
await T.go('http://localhost:5173/?debug'); await p.locator('#btnStart').click();
for (let i = 0; i < 40; i++) { await T.sleep(500); await p.keyboard.press('Space'); await p.keyboard.press('KeyE'); if (await p.evaluate(() => G.state.scene >= 1)) break; }
await T.until('G.state.scene === 1', 90, 's1');
await p.evaluate(() => { const R = G.renderer, orR = R.render.bind(R), orT = G._tick.bind(G); window.__br = []; let cur = {};
  R.render = (...a) => { const t = performance.now(); const pr = R.gl.info.programs.length; orR(...a); cur.r = performance.now() - t; cur.np = R.gl.info.programs.length - pr; };
  G._tick = (...a) => { const t = performance.now(); orT(...a); cur.t = performance.now() - t; if ((cur.r || 0) + cur.t > 40) window.__br.push({ ...cur, s: +(t / 1000).toFixed(1) }); cur = {}; };
  const oU = G.update.bind(G); G.update = (dt) => { const t = performance.now(); oU(dt); const d = performance.now() - t; if (d > 40) window.__br.push({ update: +d.toFixed(0), s: +(t / 1000).toFixed(1) }); };
  for (const [o, k] of [[G.player, 'update'], [G.hands, 'update'], [G.world, 'update'], [G.audio, 'update'], [G, 'interact'], [G.ui, 'tick'], [G.rain, 'update'], [G.dust, 'update']]) { const f = o[k].bind(o); o[k] = (...a) => { const t = performance.now(); const r = f(...a); const d = performance.now() - t; if (d > 25) window.__br.push({ fn: k, of: o.constructor.name, ms: +d.toFixed(0) }); return r; }; }
  const oS = G.say.bind(G); G.say = (id, o) => { window.__br.push({ say: id, s: +(performance.now() / 1000).toFixed(2) }); return oS(id, o); }; const oF = G.ui.fade.bind(G.ui); G.ui.fade = (...a) => { window.__br.push({ fade: a[0], s: +(performance.now() / 1000).toFixed(2) }); return oF(...a).then((r) => { window.__br.push({ fadeEnd: a[0], s: +(performance.now() / 1000).toFixed(2) }); return r; }); };
  const oV = G.audio.loadVoice.bind(G.audio); G.audio.loadVoice = (id) => { const t = performance.now(); return oV(id).then((b) => { window.__br.push({ voiceLoaded: id, s: +(performance.now() / 1000).toFixed(2), took: +(performance.now() - t).toFixed(0) }); return b; }); };
  const oP = G.audio.play.bind(G.audio); G.audio.play = (k, o) => { const t = performance.now(); const h = oP(k, o); const d = performance.now() - t; if (d > 15) window.__br.push({ play: k, ms: +d.toFixed(0) }); return h; }; }); const t1 = await p.evaluate(() => +(performance.now() / 1000).toFixed(1));
await T.sleep(15000);
console.log('scene 1 started at', t1, 's; prewarmed', await p.evaluate(() => G.prewarmed));
console.log(JSON.stringify(await p.evaluate(() => window.__long.filter((x) => x[1] >= 1)))); console.log(JSON.stringify(await p.evaluate(() => window.__br)));
await T.browser.close();
