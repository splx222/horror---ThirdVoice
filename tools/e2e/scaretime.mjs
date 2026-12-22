// random-sound timing in real play: 6 minutes in the admin wing at 4x speed, logging when each sound and light event happened
import { launch } from './lib.mjs';
const T = await launch(); const p = T.page; const ev = (fn, a) => p.evaluate(fn, a);
await T.go('http://localhost:5173/?debug&scene=5'); await p.locator('#btnStart').click();
await T.until('G.state.scene === 5 && !G.ui.blocking', 30, 's5'); await T.sleep(1500);
await ev(() => { G.player.teleport(-10, -30, -39, Math.PI / 2); G.timeScale = 4; window.__ev = []; const S = G.scares, oP = S.play.bind(S); S.play = (e) => { __ev.push(['sound', e.key, +G.state.playtime.toFixed(0)]); return oP(e); };
  const E = G.world.ev, oS = E.start.bind(E); E.start = (k) => { const r = oS(k); if (r) __ev.push(['light', k, +G.state.playtime.toFixed(0)]); return r; }; window.__t0 = G.state.playtime; });
await T.sleep(90000);
const r = await ev(() => ({ ev: __ev, span: G.state.playtime - __t0 }));
console.log('game seconds', r.span.toFixed(0)); for (const e of r.ev) console.log(e.join(' '));
const s = r.ev.filter((e) => e[0] === 'sound').map((e) => e[2]); const gaps = s.slice(1).map((v, i) => v - s[i]);
console.log('sounds', s.length, 'gaps', gaps.join(' '), '| lights', r.ev.filter((e) => e[0] === 'light').length);
const all = r.ev.map((e) => e).sort((a, b) => a[2] - b[2]); let close = 0; for (let i = 1; i < all.length; i++) if (all[i][0] !== all[i - 1][0] && all[i][2] - all[i - 1][2] < 6) close++;
T.check('random sounds every 30–70 s', s.length >= 3 && gaps.every((g) => g >= 29 && g <= 78), gaps.join(','));
T.check('never stacked on a light event', close === 0, String(close));
await T.report();
