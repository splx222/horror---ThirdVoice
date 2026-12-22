// Frame times while the game prewarms areas in the background: node hitchwarm.mjs [scene] [seconds]
import { launch } from './lib.mjs';
const sc = process.argv[2] || '0', secs = +(process.argv[3] || 40);
const T = await launch({ url: 'http://localhost:5173/?scene=' + sc }); const p = T.page;
await T.go(); await p.evaluate(() => { window.__ft = []; let last = performance.now(); const f = (t) => { window.__ft.push([t - last, t]); last = t; requestAnimationFrame(f); }; requestAnimationFrame(f); });
await p.evaluate(() => { window.__ph = []; const W = G.world, gl = G.renderer.gl; const wrap = (o, k, tag) => { const f = o[k].bind(o); o[k] = function (...a) { const t = performance.now(); const p0 = gl.info.programs.length; const r = f(...a); const d = performance.now() - t; const np = gl.info.programs.length - p0; if (d > 30 || np) window.__ph.push([tag + (a[0] && a[0].name ? ':' + a[0].name : ''), Math.round(d), Math.round(t / 100) / 10, '+' + np + 'prog']); return r; }; };
  wrap(W, 'upload', 'upload'); window.__ext = !!gl.extensions.get('KHR_parallel_shader_compile'); wrap(gl, 'compileAsync', 'compileAsync'); wrap(gl, 'compile', 'compile'); wrap(gl, 'initTexture', 'initTex'); wrap(gl, 'render', 'render'); wrap(W, 'ensure', 'ensure'); wrap(W, '_gather', 'gather');
  if (G.echo) { wrap(G.echo, 'prewarmForms', 'echoForms'); wrap(G.echo, 'setForm', 'setForm'); } if (G.audio.warmSynth) wrap(G.audio, 'warmSynth', 'warmSynth'); });
await p.locator('#btnStart').click(); const t0 = Date.now();
await p.waitForFunction(() => G.prewarmed, null, { timeout: secs * 1000 }).catch(() => console.log('prewarm not finished in', secs, 's'));
console.log('prewarm done after', ((Date.now() - t0) / 1000).toFixed(1), 's');
await T.sleep(1500);
const r = await p.evaluate(() => { const ft = window.__ft.slice(5); const long = ft.filter((f) => f[0] > 50).map((f) => [Math.round(f[0]), Math.round(f[1] / 100) / 10]); const s = ft.map((f) => f[0]).sort((a, b) => a - b); return { n: ft.length, med: s[s.length >> 1].toFixed(1), p99: s[Math.floor(s.length * 0.99)].toFixed(1), max: s[s.length - 1].toFixed(0), long }; });
console.log(JSON.stringify(r)); console.log('parallel compile ext:', await p.evaluate(() => window.__ext)); console.log('phases', JSON.stringify(await p.evaluate(() => window.__ph)));
console.log('errors:', [...new Set(T.errors)].slice(0, 8).join('\n'));
await T.browser.close();
