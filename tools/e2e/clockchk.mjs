import { launch } from './lib.mjs';
const T = await launch(); const p = T.page;
await T.go('http://localhost:5173/?debug&scene=5'); await p.locator('#btnStart').click(); await T.sleep(6000);
const read = () => p.evaluate(() => { G.world.ensure('archive'); const out = []; for (const n of ['admin', 'archive']) G.world.areas[n].group.traverse((o) => { if (o.userData.clock) out.push(n + (o.userData.clock.stopped ? ' stopped' : ' running') + ' sec=' + (-o.userData.clock.hS.rotation.z / (Math.PI * 2) * 60).toFixed(1) + ' min=' + (-o.userData.clock.hM.rotation.z / (Math.PI * 2) * 60).toFixed(2)); }); return out; });
console.log((await read()).join(' | ')); await T.sleep(5000); console.log((await read()).join(' | '));
await T.browser.close();
