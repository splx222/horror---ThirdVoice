// Quick check (not a playthrough): Daniel's print shows the owner's picture; Elizabeth is the owner's model in the
// reconstruction chamber (scene 15), Ending A (the mother by the bed, scene 30) and Ending C (the hug, scene 32).
import fs from 'node:fs';
import { launch } from '../lib.mjs';

const T = await launch({ w: 960, h: 540, url: 'http://localhost:5173/?debug' });
const { page } = T;
const shot = (n) => page.screenshot({ path: `shots/${n}.png` });
// the game starts from its menu: the debug jump needs the start button (as in the other tests)
const start = async (url) => { await T.go(url); await page.locator('#btnStart').click(); };
const modelInfo = () => page.evaluate(() => {
  const h = window.G.world.ensure('hall'); const el = h.props.eliz; if (!el) return null;
  let meshes = 0; const parts = Object.keys(el.userData.parts || {}); const bb = { min: [1e9, 1e9, 1e9], max: [-1e9, -1e9, -1e9] };
  el.updateMatrixWorld(true);
  el.traverse((o) => { if (!o.isMesh) return; meshes++; if (!o.geometry.boundingBox) o.geometry.computeBoundingBox(); const b = o.geometry.boundingBox.clone().applyMatrix4(o.matrixWorld);
    for (let i = 0; i < 3; i++) { bb.min[i] = Math.min(bb.min[i], [b.min.x, b.min.y, b.min.z][i]); bb.max[i] = Math.max(bb.max[i], [b.max.x, b.max.y, b.max.z][i]); } });
  return { model: !!el.userData.model, meshes, parts, height: +(bb.max[1] - bb.min[1]).toFixed(3), mats: [...new Set([]).add('lambert')].length, visible: el.visible };
});

// 1. the chamber: Elizabeth is the model
await start('http://localhost:5173/?debug&scene=15');
await T.until(() => { const h = window.G.world.ensure('hall'); return !!(h.props && h.props.eliz); }, 60, 'scene 15 figure');
await T.sleep(3000);
const m15 = await modelInfo();
T.check('scene 15: Elizabeth is the owner model', m15 && m15.model && m15.meshes >= 40, JSON.stringify(m15));
T.check('scene 15: rig has head/torso/arms/legs', m15 && ['head', 'torso', 'hip', 'armL', 'armR', 'legL', 'legR'].every((k) => m15.parts.includes(k)), JSON.stringify(m15 && m15.parts));
T.check('scene 15: figure is about 1.7 m tall', m15 && m15.height > 1.55 && m15.height < 1.9, 'height ' + (m15 && m15.height));
const errs15 = T.errors.length;
await page.evaluate(() => { window.G.setFear && window.G.setFear(0); });
await T.sleep(500);
await shot('t9-scene15');

// 2. Ending C: the hug
await start('http://localhost:5173/?debug&scene=32');
await T.until(() => { const h = window.G.world.ensure('hall'); return !!(h.props && h.props.eliz && h.props.eliz.visible); }, 60, 'ending C figure');
await T.sleep(7000);
const m32 = await modelInfo();
T.check('ending C: Elizabeth is the owner model', m32 && m32.model, JSON.stringify(m32 && { model: m32.model, meshes: m32.meshes }));
await shot('t9-endingC');

// 3. Ending A: the mother by the bed in the child's room
await start('http://localhost:5173/?debug&scene=30');
// the mother is added after the ending's opening speech and fade: wait for her figure
await T.until(() => { let f = false; window.G.scene.traverse((o) => { if (o.userData && o.userData.model) f = true; }); return f; }, 120, 'ending A mother');
await T.sleep(2500);
const a = await page.evaluate(() => { let n = 0, found = false; window.G.scene.traverse((o) => { if (o.userData && o.userData.model) { found = true; } if (o.isMesh && o.parent && o.parent.userData && o.parent.userData.part) n++; }); return { found, rigged: n }; });
T.check('ending A: mother figure is the owner model', a.found, JSON.stringify(a));
await shot('t9-endingA');

// 4. Daniel's print: the texture itself (the photo that item 09-D and the archive wall show)
await T.go('http://localhost:5173/?debug');
await T.sleep(1500);
const dataUrl = await page.evaluate(() => {
  const G = window.G; const d = G.itemsSys.defOf('photo09d'); const m = G.itemsSys.makeMesh(d);
  const mats = [].concat(m.material); let url = null;
  m.traverse((o) => { if (url || !o.material) return; for (const mt of [].concat(o.material)) if (mt.map && mt.map.image && mt.map.image.toDataURL && !url) url = mt.map.image.toDataURL('image/png'); });
  return url;
});
T.check('09-D print has a picture', !!dataUrl && dataUrl.length > 5000, 'bytes ' + (dataUrl ? dataUrl.length : 0));
if (dataUrl) fs.writeFileSync('shots/t9-print09d.png', Buffer.from(dataUrl.split(',')[1], 'base64'));

const newErr = T.errors.slice(errs15);
T.check('no console errors in the checked scenes', T.errors.length === 0, T.errors.slice(0, 4).join(' | '));
await T.report();
await T.browser.close();
process.exit(T.results.every((r) => r.ok) ? 0 : 1);
