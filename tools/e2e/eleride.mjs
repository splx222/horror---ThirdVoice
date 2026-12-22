import { launch } from './lib.mjs';
const T = await launch(); const p = T.page; const ev = (fn, a) => p.evaluate(fn, a);
await T.go('http://localhost:5173/?debug&scene=4'); await p.locator('#btnStart').click();
await T.until('G.state.scene === 4', 30, 's4'); await T.sleep(300);
await ev(() => { window._ft = []; window._lum = []; let l = performance.now(); const f = () => { const n = performance.now(); window._ft.push([n - l, G.state.scene, G.player.pos.y]); l = n; requestAnimationFrame(f); }; requestAnimationFrame(f); });
const shots = []; const t0 = Date.now();
for (let i = 0; i < 12; i++) { await T.sleep(1500); const n = 'ele' + i; await p.screenshot({ path: `shots/look-${n}.png` }); shots.push(n); }
T.check('arrived in the admin wing (scene 5)', await T.until('G.state.scene === 5', 20, 's5'));
console.log('ride took', ((Date.now() - t0) / 1000).toFixed(1), 's');
const r = await ev(() => { const f = window._ft.slice(5); const big = f.filter((x) => x[0] > 40); return { max: Math.max(...f.map((x) => x[0])).toFixed(1), n: f.length, big: big.slice(0, 8).map((x) => x.map((v) => +(+v).toFixed(1))) }; });
console.log('frames', r.n, 'max ms', r.max, 'long frames >40ms:', JSON.stringify(r.big));
await T.report();
