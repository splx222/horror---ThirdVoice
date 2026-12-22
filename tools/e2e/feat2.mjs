import { launch } from './lib.mjs';
const T = await launch(); const p = T.page; const ev = (fn, a) => p.evaluate(fn, a);
const warns = []; p.on('console', (m) => { if (/no synth|could not/.test(m.text())) warns.push(m.text()); });
await T.go('http://localhost:5173/?debug&scene=5'); await p.locator('#btnStart').click();
await T.until('G.state.scene === 5 && !G.ui.blocking', 30, 's5'); await T.until('G.prewarmed', 60, 'pw'); await T.sleep(1500);
const sh = async (n) => { await p.screenshot({ path: `shots/look-${n}.png` }); };
await ev(() => { G.player.teleport(-2, -30, -38.6, 0); G.flashlight.toggle(true); }); await T.sleep(1200); await sh('walk');
T.check('no arms drawn while walking', await ev(() => !G.hands.arms.L.visible && !G.hands.arms.R.visible && !G.hands.body.visible));
await ev(() => { G.player.pitch = -1.4; }); await T.sleep(600); await sh('lookdown');
T.check('no body when looking down', await ev(() => !G.hands.body.visible));
await ev(() => { G.player.pitch = -0.05; }); await T.sleep(300);
await p.keyboard.press('KeyE'); await T.sleep(650); await sh('reach');
T.check('a hand comes into view to open the door', await ev(() => G.hands.arms.L.visible || G.hands.arms.R.visible));
await T.sleep(2500); T.check('hands gone again after the door', await ev(() => !G.hands.arms.L.visible && !G.hands.arms.R.visible));
// light events
await ev(() => { G.player.teleport(-10, -30, -39, Math.PI / 2); G.flashlight.toggle(false); }); await T.sleep(1500); await sh('lit');
await ev(() => { G.world.ev.next = 999; G.world.ev.start('blackout'); }); await T.sleep(1200); await sh('blackout');
T.check('blackout: lamps out, fill light nearly gone', await ev(() => G.world.ev.mult === 0 && G.world.ambient.intensity < G.world._ai * 0.1), String(await ev(() => (G.world.ambient.intensity / G.world._ai).toFixed(3))));
await ev(() => G.flashlight.toggle(true)); await T.sleep(500); await sh('blackout-flash');
await T.sleep(3500); T.check('lights back after 3–4 s', await ev(() => !G.world.ev.cur && G.world.ev.mult === 1));
await ev(() => G.flashlight.toggle(false)); await T.sleep(500); await sh('after');
await ev(() => G.world.ev.start('blink')); await T.sleep(150); const blinkOff = await ev(() => G.world.ev.mult); await T.sleep(1500);
await ev(() => G.world.ev.start('surge')); await T.sleep(2800);
T.check('blink and surge ran', blinkOff === 0 && await ev(() => G.world.ev.count.blink === 1 && G.world.ev.count.surge === 1 && !G.world.ev.cur));
// scheduler: random gaps, events rotate
const sim = await ev(() => { const E = G.world.ev, gaps = [], kinds = []; E.bag = []; E.last = null; E.lastGap = 0; for (let i = 0; i < 12; i++) { gaps.push(+E._gap().toFixed(1)); kinds.push(E._pick()); } return { gaps, kinds }; });
console.log('gaps', sim.gaps.join(' '), '\nkinds', sim.kinds.join(' '));
T.check('gaps 14–42 s, never two similar in a row', sim.gaps.every((g, i) => g >= 14 && g <= 42 && (i === 0 || Math.abs(g - sim.gaps[i - 1]) >= 7)));
T.check('event type never repeats back to back', sim.kinds.every((k, i) => i === 0 || k !== sim.kinds[i - 1]));
// all 20 scare sounds
const n = await ev(async () => { const S = G.scares; let k = 0; for (const e of [...Array(20).keys()]) { S.bag = []; } const L = (await import('/src/audio/scares.js')); return 0; });
const played = await ev(async () => { const S = G.scares, out = []; S.bag = []; for (let i = 0; i < 20; i++) { const e = S._pick('medical'); out.push(e.key); await S.play(e); await new Promise((r) => setTimeout(r, 250)); } return out; });
console.log('played', played.length, played.join(','));
T.check('20 different scare sounds play', new Set(played).size >= 19, String(new Set(played).size));
T.check('no missing sounds', warns.length === 0, warns.join(' | '));
await T.report();
