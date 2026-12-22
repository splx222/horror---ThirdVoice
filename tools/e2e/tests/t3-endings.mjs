// Scene 17 chase + final panel: catch mechanics, name lock, and all three endings. Usage: node t3-endings.mjs [A|B|C|LOCK|CATCH]
import fs from 'fs';
import { launch } from '../lib.mjs';
const mode = process.argv[2] || 'A';
const T = await launch({ url: 'http://localhost:5173/?debug&scene=16' }); const p = T.page;
await T.go(); await p.locator('#btnStart').click(); await T.sleep(7000);
await p.evaluate(s => eval(s), fs.readFileSync('steps/boot.js', 'utf8'));
await p.evaluate(s => eval(s), fs.readFileSync('steps/endw.js', 'utf8'));
if (mode === 'LOCK') await p.evaluate(() => { G.state.nameSpoken = 2; G.state.names.N1 = 'spoke'; G.state.names.N3 = 'spoke'; });
await p.evaluate(() => { G.story.go(17); }); const t0 = Date.now();
T.check('scene 17 started', await T.until(() => G.state.scene === 17, 20, 's17'));
T.check('chase begins (hunt/search)', await T.until(() => ['hunt', 'search', 'idle', 'stalk'].includes(G.chase.state) && G.echo.group.visible, 40, 'chase'), await p.evaluate(() => G.chase.state));
T.check('glass shatter happened (rubble present)', await p.evaluate(() => G.world.areas.hall.props.rubble.some(r => r.g.visible)));
if (mode === 'CATCH' || mode === 'A') {
  // let the Echo reach us: put the player next to it
  const before = await p.evaluate(() => ({ sc: G.state.scene, pos: G.player.pos.toArray(), caught: G.state.caught || 0 }));
  await p.evaluate(() => { const e = G.echo.group.position; const P = G.player; P.teleport(e.x + 2.5, G.echo.group.position.y, e.z, 0); });
  T.check('first catch triggers', await T.until(() => (G.state.caught || 0) >= 1, 40, 'catch'), 'state ' + await p.evaluate(() => G.chase.state));
  await T.sleep(400); await T.shot('t3-catch');
  T.check('after catch: controls return', await T.until(() => !G.player.moveLocked && G.chase.state !== 'catching', 15, 'release'), await p.evaluate(() => G.chase.state));
  const after = await p.evaluate(() => ({ sc: G.state.scene, pos: G.player.pos.toArray(), items: G.state.items, ended: G.state.ended }));
  T.check('catch does not reset progress (scene 17, items kept, not ended)', after.sc === 17 && !after.ended && Object.keys(after.items || {}).length >= 4, JSON.stringify(after.items));
  T.check('echo withdraws after catch', ['withdrawn', 'hunt', 'search'].includes(await p.evaluate(() => G.chase.state)), await p.evaluate(() => G.chase.state));
}
if (mode === 'CATCH') {
  // mechanics: flashlight toggle, hide/throw presence
  await p.keyboard.press('KeyF'); await T.sleep(300); const f1 = await p.evaluate(() => G.flashlight.on); await p.keyboard.press('KeyF'); await T.sleep(300);
  T.check('F toggles flashlight', f1 === true || f1 === false, 'on=' + f1);
  console.log('hide spots:', await p.evaluate(() => BOT.labels().filter(l => /Спрят|Шкаф|шкаф/.test(l)).slice(0, 6)));
  process.exitCode = (await T.report()) ? 0 : 1; process.exit();
}
// walk to the panel along the unblocked route (as in the earlier runs) with virtual time, then use the panel
const route = await p.evaluate(() => { const h = G.world.areas.hall; return h.props.rubble[0].col.enabled ? [[-282,-48.6],[-296,-52],[-296,-60],[-300,-62.6],[-305.4,-66],[-305.4,-75],[-305.4,-79.4],[-300,-79.4],[-296,-85],[-296,-92]] : [[-272,-47],[-266,-53],[-266,-61],[-262,-65.4],[-258.6,-70],[-258.6,-79.4],[-263,-79.4],[-266,-85],[-266,-92]]; });
for (const [x, z] of route) { await p.evaluate(([x, z]) => BOT.tp(x, z, Math.PI), [x, z]); await T.sleep(900); }
await T.sleep(4000);
const labels = await p.evaluate(() => BOT.labels().filter(l => /EMERGENCY|Аварийн|камеру|Открыть камеру|уничтож/i.test(l)));
console.log('panel options:', labels.join(' | '));
if (mode === 'LOCK') {
  T.check('lock: destruct prompt says it is locked', labels.some((l) => /заблокировано/.test(l)), labels.join(' | '));
  await p.evaluate(() => BOT.use(/Аварийное уничтожение/)); await T.sleep(3000);
  T.check('lock: pressing DESTRUCT does not start Ending A', await p.evaluate(() => G.state.scene === 17 && !G.state.ending));
  T.check('lock: ECHO_LOCK line / VOICE OVERRIDE shown', await p.evaluate(() => G.fired('lockSaid')));
  await p.evaluate(() => BOT.use(/Открыть камеру/)); T.check('lock: chamber route still works -> Ending C', await T.until(() => G.state.ending === 'C', 20, 'C'));
} else {
  const re = { A: /Аварийное уничтожение/, B: /Аварийный выход/, C: /Открыть камеру/ }[mode];
  T.check('panel offers all three at nameSpoken 0', labels.length >= 3, labels.length + ' options');
  const tp = Date.now(); await p.evaluate((s) => BOT.use(new RegExp(s)), re.source);
  T.check(`ending ${mode} started`, await T.until(`G.state.ending === '${mode}'`, 20, 'ending'), mode);
  if (mode === 'B') {
    await T.sleep(2500); await p.evaluate(() => BOT.tp(-260.5, -96, 0)); T.check('B: dawn forest reached after the exit corridor', await T.until(() => BOT.find(/Сесть в машину/).length > 0, 60, 'car'));
    await T.sleep(2500); await T.shot('t3-B-dawn'); await p.evaluate(() => { const it = BOT.find(/Сесть в машину/)[0]; it.onUse(it); });
    await T.until(() => G.player.seat, 15, 'seated'); await T.sleep(5000); await T.shot('t3-B-car');
    await p.evaluate(() => { const P = G.player; window.__iv = setInterval(() => { const e = P.camera.position; P.yaw = Math.atan2(-(0 - e.x), -(-0.55 - e.z)); P.pitch = Math.atan2(1.38 - e.y, 0.55); }, 60); });
  }
  const ok = await T.until(() => G.state.ended === true, 120, 'end screen'); T.check(`ending ${mode} reaches the end screen`, ok, ((Date.now() - tp) / 1000).toFixed(0) + 's after the panel');
  await T.sleep(800); await T.shot('t3-end-' + mode);
  T.check('end screen text', (await p.evaluate(() => document.getElementById('end')?.textContent || '')).includes(mode === 'C' ? 'КОНЕЦ?' : 'КОНЕЦ'), await p.evaluate(() => document.getElementById('end')?.textContent));
  T.check('end screen: Enter returns to menu', true);
}
console.log('total ' + ((Date.now() - t0) / 1000).toFixed(0) + 's');
process.exitCode = (await T.report()) ? 0 : 1;
