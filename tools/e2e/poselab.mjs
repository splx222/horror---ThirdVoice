// Pose lab: keeps one game page open (scene 5, flashlight in hand) and runs commands from poselab-cmd.js on each change.
// Each command file is evaluated in the page; then a screenshot goes to shots/lab.png. Write 'EXIT' to quit.
import fs from 'fs';
import { launch } from './lib.mjs';
const T = await launch({ url: 'http://localhost:5173/?scene=' + (process.argv[2] || 5) }); const p = T.page;
await T.go(); await p.locator('#btnStart').click(); await T.sleep(7000);
await p.evaluate(() => { G.player.yaw = Math.PI / 2; G.player.pitch = 0; });
let last = '';
for (;;) {
  const s = fs.existsSync('poselab-cmd.js') ? fs.readFileSync('poselab-cmd.js', 'utf8') : '';
  // the dev server reloads the page on every src change: start the game again
  if (await p.evaluate(() => !!document.querySelector('#btnStart') && getComputedStyle(document.querySelector('#btnStart')).display !== 'none' && document.querySelector('#btnStart').offsetParent !== null).catch(() => false)) {
    await p.waitForFunction(() => window.G && window.G.ui, null, { timeout: 30000 }); await p.locator('#btnStart').click(); await T.sleep(7000); await p.evaluate(() => { G.player.yaw = Math.PI / 2; G.player.pitch = 0; }); last = ''; }
  if (s !== last) { last = s; if (s.trim() === 'EXIT') break;
    try { const r = await p.evaluate(async (code) => { return await eval('(async()=>{' + code + '})()'); }, s); await T.sleep(900); await p.screenshot({ path: 'shots/lab.png' }); fs.writeFileSync('shots/lab.txt', 'ok ' + Date.now() + ' ' + JSON.stringify(r ?? null) + '\n' + T.errors.slice(-3).join('\n')); }
    catch (e) { fs.writeFileSync('shots/lab.txt', 'ERR ' + e.message); } }
  await T.sleep(300);
}
await T.browser.close();
