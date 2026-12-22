import { launch } from './lib.mjs';
const T = await launch(); const p = T.page; const ev = (fn, a) => p.evaluate(fn, a);
await T.go('http://localhost:5173/?debug&scene=5'); await p.locator('#btnStart').click();
await T.until('G.state.scene === 5 && !G.ui.blocking', 30, 's5'); await T.sleep(1500);
await ev(() => { G.player.teleport(-2, -30, -38.6, 0); G.flashlight.toggle(true); G.world.setMood({ ambient: [0xffffff, 0.6] }, true); }); await T.sleep(1000);
await p.keyboard.press('KeyE'); const names = [];
for (let i = 0; i < 8; i++) { await T.sleep(180); const n = 'rs' + i; names.push(n); await p.screenshot({ path: `shots/look-${n}.png` }); console.log(n, await ev(() => { const R = G.hands.reach, a = G.hands.arms; return JSON.stringify({ side: R && R.side, w: R && +R.w.toFixed(2), Lv: a.L.visible, Rv: a.R.visible, Lp: a.L.position.toArray().map((v) => +v.toFixed(2)), Rp: a.R.position.toArray().map((v) => +v.toFixed(2)), sc: +a.R.scale.z.toFixed(2) }); })); }
await T.browser.close(); console.log(names.join(' '));
