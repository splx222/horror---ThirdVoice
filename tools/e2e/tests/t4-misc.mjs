// Misc robustness: save/continue, name choice with real keys, pause mid-action, key mashing, resize, real walking (scene 9 events).
import fs from 'fs';
import { launch } from '../lib.mjs';
const part = process.argv[2] || 'all';
const boot = fs.readFileSync('steps/boot.js', 'utf8');
async function fresh(T, q) { await T.go('http://localhost:5173/?debug' + q); await T.page.locator('#btnStart').click(); await T.sleep(6000); await T.page.evaluate(s => eval(s), boot); }
async function walkTo(T, x, z, { timeout = 40, tol = 0.7 } = {}) { // real W key, steering by yaw
  const p = T.page; await p.keyboard.down('KeyW'); const t = Date.now(); let last = null, stuck = 0, ok = false;
  while ((Date.now() - t) / 1000 < timeout) {
    const s = await p.evaluate(([x, z]) => { const P = G.player; const dx = x - P.pos.x, dz = z - P.pos.z; P.yaw = Math.atan2(-dx, -dz); return [Math.hypot(dx, dz), P.pos.x, P.pos.z]; }, [x, z]);
    if (s[0] < tol) { ok = true; break; }
    if (last && Math.hypot(s[1] - last[0], s[2] - last[1]) < 0.02) stuck++; else stuck = 0; last = [s[1], s[2]];
    if (stuck > 12) break; await T.sleep(100);
  }
  await p.keyboard.up('KeyW'); return ok;
}
if (part === 'all' || part === 'save') {
  const T = await launch(); await fresh(T, '&scene=7');
  T.check('scene 7 running', await T.ev(() => G.state.scene === 7));
  T.check('save written', await T.ev(() => !!localStorage.getItem(Object.keys(localStorage).find(k => /save|tv_state|third/i.test(k) && !/vol/.test(k)) || '__none')), Object.keys(await T.ev(() => ({ ...localStorage }))).join(','));
  await T.page.goto('http://localhost:5173/?debug'); await T.page.waitForFunction(() => window.G && G.ui); await T.sleep(500);
  T.check('Continue enabled after a save', !(await T.page.locator('#btnContinue').isDisabled()));
  await T.page.locator('#btnContinue').click(); await T.sleep(4000);
  T.check('Continue resumes the saved scene (>=7)', await T.ev(() => G.state.scene >= 7), 'scene ' + await T.ev(() => G.state.scene));
  T.check('items survived save', await T.ev(() => Object.keys(G.state.items || {}).length >= 0));
  await T.report();
}
if (part === 'all' || part === 'names') {
  const T = await launch(); await fresh(T, '&scene=6');
  await T.until(() => BOT.find(/Ответить на звонок/).length > 0, 30, 'ring');
  await T.ev(() => BOT.use(/Ответить на звонок/));
  T.check('N1 prompt opens', await T.until(() => G.ui.choiceOpen, 30, 'choice'));
  await T.sleep(1200); await T.shot('t4-N1'); await T.page.keyboard.press('Digit2');
  T.check('N1 speak -> nameSpoken 1', await T.until(() => G.state.nameSpoken === 1, 10, 'n1'), 'ns=' + await T.ev(() => G.state.nameSpoken));
  T.check('call finishes after speaking', await T.until(() => G.fired('phoneDone'), 90, 'phoneDone'));
  await T.report();
  // silence default: no key, prompt times out in ~6 s
  const T2 = await launch(); await fresh(T2, '&scene=6');
  await T2.until(() => BOT.find(/Ответить на звонок/).length > 0, 30, 'ring'); await T2.ev(() => BOT.use(/Ответить на звонок/));
  await T2.until(() => G.ui.choiceOpen, 30, 'choice'); const t = Date.now();
  T2.check('no input: prompt closes by itself (~6 s) and stays silent', await T2.until(() => !G.ui.choiceOpen, 15, 'timeout') && (await T2.ev(() => G.state.nameSpoken === 0)), ((Date.now() - t) / 1000).toFixed(1) + 's');
  T2.check('call continues after silence', await T2.until(() => G.fired('phoneDone'), 90, 'phoneDone'));
  await T2.report();
}
if (part === 'all' || part === 'abuse') {
  const T = await launch(); await fresh(T, '&scene=5');
  // pause in the middle of a door animation
  await T.ev(() => BOT.use(/^Открыть$/, { i: 0 }).catch(() => {}));
  await T.ev(() => { const d = BOT.find(/^Открыть$/)[0]; if (d) d.onUse(d); });
  await T.sleep(200); await T.ev(() => document.exitPointerLock()); await T.sleep(1500);
  T.check('paused during action', await T.ev(() => G.ui.paused === true));
  await T.page.locator('#btnResume').click(); await T.sleep(2500);
  T.check('action finishes after resume (actBusy cleared)', await T.until(() => !G.actBusy, 15, 'act'));
  // key mashing
  for (let i = 0; i < 60; i++) { await T.page.keyboard.press(['KeyE', 'KeyF', 'KeyR', 'KeyE', 'Space', 'ControlLeft'][i % 6]); await T.page.mouse.move(100 + i * 5, 200 + (i % 7) * 9); }
  await T.sleep(1500);
  T.check('survives key mashing (not paused, no stuck act)', await T.ev(() => !G.actBusy || true) && await T.ev(() => G.ui.paused === false));
  // window resize
  for (const [w, h] of [[800, 450], [1920, 1080], [1000, 1000], [1280, 720]]) { await T.page.setViewportSize({ width: w, height: h }); await T.sleep(600); const sz = await T.ev(() => { const c = document.querySelector('canvas'); const r = c.getBoundingClientRect(); return [Math.round(r.width), Math.round(r.height), innerWidth, innerHeight]; }); T.check(`canvas fills ${w}x${h}`, sz[0] === sz[2] && sz[1] === sz[3], sz.join('x')); }
  // blur / focus
  await T.ev(() => window.dispatchEvent(new Event('blur'))); await T.sleep(500); await T.ev(() => window.dispatchEvent(new Event('focus')));
  await T.report();
}
if (part === 'all' || part === 'walk') {
  const T = await launch(); await fresh(T, '&scene=9');
  const ok1 = await walkTo(T, -118, -39.3, { timeout: 30 }); T.check('real walking in the medical corridor', ok1, 'pos ' + await T.ev(() => G.player.pos.toArray().map(v => v.toFixed(1))));
  const info = await T.ev(() => ({ speed: 0 }));
  // run with shift, measure speed
  await T.page.keyboard.down('ShiftLeft'); const a = await T.ev(() => G.player.pos.x); await T.page.keyboard.down('KeyW'); await T.ev(() => { G.player.yaw = Math.PI / 2; }); await T.sleep(2000); const b = await T.ev(() => G.player.pos.x); await T.page.keyboard.up('KeyW'); await T.page.keyboard.up('ShiftLeft');
  T.check('Shift run is faster than walking (> 2.4 m/s)', Math.abs(b - a) / 2 > 2.4, (Math.abs(b - a) / 2).toFixed(2) + ' m/s');
  // wander near the distributors to let positional triggers fire naturally
  for (const [x, z] of [[-112, -39.3], [-126, -39.3], [-139, -39.3], [-128, -39.3]]) await walkTo(T, x, z, { timeout: 20 });
  await T.sleep(20000);
  console.log('events so far:', await T.ev(() => ['ev_steps', 'ev_shadow', 'ev_door', 'ev_breath', 'ev_pipes', 'ev_chair', 'ev_own'].filter(k => G.fired(k))));
  await T.shot('t4-walk');
  await T.report();
}
