import { launch } from './lib.mjs';
const T = await launch(); const p = T.page; const ev = (fn, a) => p.evaluate(fn, a);
await T.go('http://localhost:5173/?debug&scene=1'); await p.locator('#btnStart').click();
await T.until('G.state.scene === 1 && G.player.seat', 30, 's1'); await T.sleep(5000);
await T.shot('car-fwd');
await ev(() => { G.player.yaw = -1.25; G.player.pitch = -0.35; }); await T.sleep(1200); await T.shot('car-right');
await ev(() => { G.player.yaw = 0.9; G.player.pitch = -0.1; }); await T.sleep(1200); await T.shot('car-left');
// take an item with the right hand: aim at the flashlight
await ev(() => { const it = G.world.inter.find((q) => /Фонарик/.test(typeof q.label === 'function' ? q.label() : q.label)); const t = G.act.anchorOf(it)(); const P = G.player, e = P.camera.position; P.yaw = Math.atan2(-(t.x - e.x), -(t.z - e.z)); P.pitch = Math.atan2(t.y - e.y, Math.hypot(t.x - e.x, t.z - e.z)); });
await T.sleep(400); await p.keyboard.press('KeyE'); await T.sleep(500); await T.shot('car-reach');
console.log('reach side', await ev(() => G.hands.reach && G.hands.reach.side));
await T.until('G.examining', 8, 'exam'); await T.sleep(900); await T.shot('car-exam'); await p.keyboard.press('KeyR'); await T.sleep(800);
// give the rest, finish the scene flow
await ev(() => { for (const k of ['flashlight', 'recorder', 'pass', 'photo']) G.give(k); });
const ok = await T.until(`G.world.inter.some((q) => q.label === 'Выйти из машины' && q.enabled)`, 60, 'exit ready'); T.check('exit handle enabled', ok);
await ev(() => { G.player.yaw = 1.2; G.player.pitch = -0.35; }); await T.sleep(600);
const pr = await ev(() => { const e = document.getElementById('prompt'); return +e.style.opacity > 0.5 ? e.textContent : ''; }); T.check('prompt on looking left', /Выйти/.test(pr), pr);
const hitch = await ev(() => { window._ft = []; let l = performance.now(); const f = () => { const n = performance.now(); window._ft.push(n - l); l = n; if (window._ft.length < 900) requestAnimationFrame(f); }; requestAnimationFrame(f); return 1; });
await p.keyboard.press('KeyE');
for (const [ms, n] of [[900, 'exit1'], [700, 'exit2'], [800, 'exit3'], [900, 'exit4'], [1000, 'exit5']]) { await T.sleep(ms); await T.shot(n); }
T.check('scene 2 after getting out', await T.until('G.state.scene === 2 && !G.player.seat', 10, 's2'));
console.log('pos', await ev(() => G.player.pos.toArray().map((v) => v.toFixed(2)).join(',') + ' yaw ' + G.player.yaw.toFixed(2)));
console.log('max frame ms during exit', await ev(() => Math.max(...window._ft.slice(2)).toFixed(1)));
await T.report();
